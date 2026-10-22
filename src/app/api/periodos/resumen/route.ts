import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { calculateCash } from "@/lib/domain";

export async function GET() {
  const { supabase, user } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const { data: periodo, error: periodError } = await supabase.from("periodos_caja").select("id,codigo_periodo,fondo_inicial,estado").eq("estado", "ABIERTO").single();
  if (periodError || !periodo) return NextResponse.json({ error: "No existe un período abierto" }, { status: 404 });
  const [{ data: pedidos, error: pedidosError }, { data: gastos, error: gastosError }] = await Promise.all([supabase.from("pedidos").select("id,kilos,monto_compra_total,monto_venta_total,ganancia_bruta,cliente_proveedor,estado,es_saldo_inicial").eq("periodo_id", periodo.id), supabase.from("gastos_perdidas").select("monto").eq("periodo_id", periodo.id)]);
  if (pedidosError || gastosError) return NextResponse.json({ error: "No fue posible leer el flujo del período" }, { status: 500 });
  const rows = pedidos ?? [];
  const totalGastos = (gastos ?? []).reduce((sum, item) => sum + Number(item.monto), 0);
  // Los pendientes trasladados ya se pagaron en el período anterior: no se restan dos veces.
  const comprasNuevas = rows.filter((item) => !item.es_saldo_inicial);
  const cash = calculateCash(Number(periodo.fondo_inicial), comprasNuevas.map((item) => ({ montoCompraTotal: Number(item.monto_compra_total) })), [totalGastos]);
  const ventasCobradas = rows.filter((item) => item.estado === "COMPLETADO").reduce((sum, item) => sum + Number(item.monto_venta_total ?? 0), 0);
  const compras = comprasNuevas.reduce((sum, item) => sum + Number(item.monto_compra_total), 0);
  const utilidadBruta = rows.filter((item) => item.estado === "COMPLETADO").reduce((sum, item) => sum + Number(item.ganancia_bruta ?? 0), 0);
  const pendientes = rows.filter((item) => item.estado === "PENDIENTE");
  return NextResponse.json({ data: { id: periodo.id, periodo: periodo.codigo_periodo, fondoInicial: Number(periodo.fondo_inicial), comprasPagadas: compras, ventasCobradas, gastos: totalGastos, efectivoTeorico: cash.efectivoTeorico, efectivoEnCajaEstimado: cash.efectivoTeorico + ventasCobradas, utilidadBruta, utilidadNeta: utilidadBruta - totalGastos, pendientes: pendientes.length, capitalEnPendientes: pendientes.reduce((sum, item) => sum + Number(item.monto_compra_total), 0), pendientesDetalle: pendientes.map((item) => ({ id: item.id, kilos: Number(item.kilos), compra: Number(item.monto_compra_total), cliente: item.cliente_proveedor })), kilos: rows.reduce((sum, item) => sum + Number(item.kilos), 0) } });
}
