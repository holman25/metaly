create or replace function public.cerrar_periodo(p_periodo_id uuid, p_efectivo_real_fisico numeric)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  current_period public.periodos_caja%rowtype;
  next_period public.periodos_caja%rowtype;
  purchases numeric := 0;
  expenses numeric := 0;
  collected numeric := 0;
  theoretical numeric := 0;
  expected_cash numeric := 0;
  moved integer := 0;
begin
  if not public.is_admin() then raise exception 'Solo un administrador puede cerrar períodos'; end if;
  if p_efectivo_real_fisico is null or p_efectivo_real_fisico < 0 then raise exception 'El efectivo físico contado no es válido'; end if;
  select * into current_period from public.periodos_caja where id = p_periodo_id and estado = 'ABIERTO' for update;
  if not found then raise exception 'Período abierto no encontrado'; end if;
  select coalesce(sum(monto_compra_total), 0), coalesce(sum(monto_venta_total) filter (where estado = 'COMPLETADO'), 0) into purchases, collected from public.pedidos where periodo_id = p_periodo_id;
  select coalesce(sum(monto), 0) into expenses from public.gastos_perdidas where periodo_id = p_periodo_id;
  theoretical := current_period.fondo_inicial - purchases - expenses;
  expected_cash := theoretical + collected;
  update public.periodos_caja set estado = 'CERRADO', fecha_cierre = now(), efectivo_teorico = theoretical, efectivo_real_fisico = p_efectivo_real_fisico, diferencia_faltante = expected_cash - p_efectivo_real_fisico, cerrado_por_user_id = auth.uid() where id = p_periodo_id;
  insert into public.periodos_caja(codigo_periodo, fondo_inicial, estado) values ('PER-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISS'), expected_cash, 'ABIERTO') returning * into next_period;
  update public.pedidos set periodo_id = next_period.id, es_saldo_inicial = true where periodo_id = p_periodo_id and estado = 'PENDIENTE';
  get diagnostics moved = row_count;
  return jsonb_build_object('periodoCerrado', current_period.codigo_periodo, 'siguientePeriodo', next_period.id, 'efectivoEsperado', expected_cash, 'pendientesMigrados', moved);
end $$;

revoke all on function public.cerrar_periodo(uuid, numeric) from public;
grant execute on function public.cerrar_periodo(uuid, numeric) to authenticated;

