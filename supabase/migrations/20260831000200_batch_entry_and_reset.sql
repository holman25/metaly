-- Consolidados tipo Excel y limpieza inicial de datos operativos.
-- Conserva auth.users, public.users y public.profiles.

alter table public.pedidos add column if not exists formula_kilos text;
alter table public.pedidos add column if not exists formula_compra text;
alter table public.pedidos add column if not exists formula_venta text;
alter table public.gastos_perdidas add column if not exists formula_monto text;

-- Limpieza solicitada: nunca elimina cuentas de autenticación ni perfiles.
delete from public.liquidaciones_socios;
delete from public.gastos_perdidas;
delete from public.pedidos;
delete from public.periodos_caja;
delete from public.audit_logs;
delete from public.inversor_cierre;
delete from public.cierres;
delete from public.facturas;

create or replace function public.guardar_consolidado(p_periodo_id uuid, p_pedidos jsonb, p_gastos jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  item jsonb;
  pedidos_guardados integer := 0;
  gastos_guardados integer := 0;
begin
  if not public.is_admin() then raise exception 'Solo un administrador puede guardar consolidados'; end if;
  if not exists (select 1 from public.periodos_caja where id = p_periodo_id and estado = 'ABIERTO') then
    raise exception 'El período no existe o está cerrado';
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
  return jsonb_build_object('pedidos', pedidos_guardados, 'gastos', gastos_guardados);
end $$;

revoke all on function public.guardar_consolidado(uuid, jsonb, jsonb) from public;
grant execute on function public.guardar_consolidado(uuid, jsonb, jsonb) to authenticated;

