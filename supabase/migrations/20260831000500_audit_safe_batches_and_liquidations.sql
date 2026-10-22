-- Evita que un reintento del mismo botón duplique un consolidado y registra
-- liquidaciones al cerrar un período cuando hay socios configurados.

create table if not exists public.lotes_consolidado (
  id uuid primary key,
  periodo_id uuid not null references public.periodos_caja(id),
  creado_por uuid not null references public.users(id),
  created_at timestamptz not null default now()
);

alter table public.lotes_consolidado enable row level security;
drop policy if exists lotes_consolidado_admin_read on public.lotes_consolidado;
create policy lotes_consolidado_admin_read on public.lotes_consolidado for select using (public.is_admin());

create or replace function public.guardar_consolidado(
  p_periodo_id uuid,
  p_lote_id uuid,
  p_pedidos jsonb,
  p_gastos jsonb
)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  item jsonb;
  pedidos_guardados integer := 0;
  gastos_guardados integer := 0;
begin
  if not public.is_admin() then raise exception 'Solo un administrador puede guardar consolidados'; end if;
  if p_lote_id is null then raise exception 'El identificador del lote es obligatorio'; end if;
  if not exists (select 1 from public.periodos_caja where id = p_periodo_id and estado = 'ABIERTO') then
    raise exception 'El período no existe o está cerrado';
  end if;

  insert into public.lotes_consolidado(id, periodo_id, creado_por)
  values (p_lote_id, p_periodo_id, auth.uid())
  on conflict (id) do nothing;
  if not found then
    return jsonb_build_object('pedidos', 0, 'gastos', 0, 'yaGuardado', true);
  end if;

  for item in select * from jsonb_array_elements(coalesce(p_pedidos, '[]'::jsonb)) loop
    insert into public.pedidos(periodo_id, tipo_operacion, kilos, precio_compra_unitario, precio_venta_unitario, monto_compra_total, monto_venta_total, ganancia_bruta, cliente_proveedor, estado, formula_kilos, formula_compra, formula_venta)
    values (p_periodo_id, (item->>'tipoOperacion')::public.tipo_operacion, (item->>'kilos')::numeric, nullif(item->>'precioCompraUnitario','')::numeric, nullif(item->>'precioVentaUnitario','')::numeric, (item->>'montoCompraTotal')::numeric, nullif(item->>'montoVentaTotal','')::numeric, nullif(item->>'gananciaBruta','')::numeric, nullif(item->>'clienteProveedor',''), (item->>'estado')::public.pedido_estado, nullif(item->>'formulaKilos',''), nullif(item->>'formulaCompra',''), nullif(item->>'formulaVenta',''));
    pedidos_guardados := pedidos_guardados + 1;
  end loop;
  for item in select * from jsonb_array_elements(coalesce(p_gastos, '[]'::jsonb)) loop
    insert into public.gastos_perdidas(periodo_id, concepto, monto, formula_monto)
    values (p_periodo_id, left(item->>'concepto', 200), (item->>'monto')::numeric, nullif(item->>'formulaMonto',''));
    gastos_guardados := gastos_guardados + 1;
  end loop;
  return jsonb_build_object('pedidos', pedidos_guardados, 'gastos', gastos_guardados, 'yaGuardado', false);
end $$;

revoke all on function public.guardar_consolidado(uuid, jsonb, jsonb) from public;
revoke all on function public.guardar_consolidado(uuid, uuid, jsonb, jsonb) from public;
grant execute on function public.guardar_consolidado(uuid, uuid, jsonb, jsonb) to authenticated;

create or replace function public.cerrar_periodo(p_periodo_id uuid, p_efectivo_real_fisico numeric)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  current_period public.periodos_caja%rowtype;
  next_period public.periodos_caja%rowtype;
  purchases numeric := 0;
  expenses numeric := 0;
  collected numeric := 0;
  gross_profit numeric := 0;
  expected_cash numeric := 0;
  net_profit numeric := 0;
  shares_total numeric := 0;
  moved integer := 0;
begin
  if not public.is_admin() then raise exception 'Solo un administrador puede cerrar períodos'; end if;
  if p_efectivo_real_fisico is null or p_efectivo_real_fisico < 0 then raise exception 'El efectivo físico contado no es válido'; end if;
  select * into current_period from public.periodos_caja where id = p_periodo_id and estado = 'ABIERTO' for update;
  if not found then raise exception 'Período abierto no encontrado'; end if;
  select coalesce(sum(monto_compra_total), 0), coalesce(sum(monto_venta_total) filter (where estado = 'COMPLETADO'), 0), coalesce(sum(ganancia_bruta) filter (where estado = 'COMPLETADO'), 0)
  into purchases, collected, gross_profit from public.pedidos where periodo_id = p_periodo_id and not es_saldo_inicial;
  select coalesce(sum(monto), 0) into expenses from public.gastos_perdidas where periodo_id = p_periodo_id;
  expected_cash := current_period.fondo_inicial - purchases - expenses + collected;
  net_profit := greatest(gross_profit - expenses, 0);
  update public.periodos_caja set estado = 'CERRADO', fecha_cierre = now(), efectivo_teorico = expected_cash, efectivo_real_fisico = p_efectivo_real_fisico, diferencia_faltante = expected_cash - p_efectivo_real_fisico, cerrado_por_user_id = auth.uid() where id = p_periodo_id;
  select coalesce(sum(porcentaje_participacion), 0) into shares_total from public.users where estado and porcentaje_participacion > 0;
  if shares_total > 0 and net_profit > 0 then
    insert into public.liquidaciones_socios(periodo_id, socio_id, parte_frecuencia, monto_liquidado)
    select p_periodo_id, id, concat(porcentaje_participacion::text, '%'), round(net_profit * porcentaje_participacion / shares_total, 2)
    from public.users where estado and porcentaje_participacion > 0;
  end if;
  insert into public.periodos_caja(codigo_periodo, fondo_inicial, estado) values ('PER-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS'), p_efectivo_real_fisico, 'ABIERTO') returning * into next_period;
  update public.pedidos set periodo_id = next_period.id, es_saldo_inicial = true where periodo_id = p_periodo_id and estado = 'PENDIENTE';
  get diagnostics moved = row_count;
  return jsonb_build_object('periodoCerrado', current_period.codigo_periodo, 'siguientePeriodo', next_period.id, 'efectivoEsperado', expected_cash, 'utilidadNeta', net_profit, 'pendientesMigrados', moved);
end $$;

