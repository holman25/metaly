import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { calculateCash } from "@/lib/domain";
import PendingOrders from "@/components/PendingOrders";

const money = (value: number) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(value);

export default async function CajaPage() {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) redirect("/login");
  if (profile?.rol !== "ADMIN") redirect("/dashboard");
  const { data: period } = await supabase.from("periodos_caja").select("*").eq("estado", "ABIERTO").single();
  if (!period) return <div className="rounded-2xl p-8 text-white">No hay un período abierto.</div>;
  const [{ data: orders }, { data: expenses }] = await Promise.all([supabase.from("pedidos").select("*").eq("periodo_id", period.id).order("created_at", { ascending: false }), supabase.from("gastos_perdidas").select("*").eq("periodo_id", period.id)]);
  const rows = orders ?? [];
  const gastos = (expenses ?? []).reduce((sum, item) => sum + Number(item.monto), 0);
  const comprasNuevas = rows.filter((row) => !row.es_saldo_inicial);
  const cash = calculateCash(Number(period.fondo_inicial), comprasNuevas.map((row) => ({ montoCompraTotal: Number(row.monto_compra_total) })), [gastos]);
  const cobradas = rows.filter((row) => row.estado === "COMPLETADO");
  const ventas = cobradas.reduce((sum, row) => sum + Number(row.monto_venta_total ?? 0), 0);
  const pendientes = rows.filter((row) => row.estado === "PENDIENTE");
  const efectivo = cash.efectivoTeorico + ventas;
  const cards = [["Efectivo estimado", money(efectivo), "#4edea3"], ["Egresos compras nuevas", money(comprasNuevas.reduce((sum, row) => sum + Number(row.monto_compra_total), 0)), "#ffb95f"], ["Ventas cobradas", money(ventas), "#adc6ff"], ["Por cobrar", `${pendientes.length} · ${money(pendientes.reduce((sum, row) => sum + Number(row.monto_compra_total), 0))}`, "#ffb95f"], ["Gastos/pérdidas", money(gastos), "#ffb4ab"]] as const;
  return <div className="space-y-8 max-w-[1400px] mx-auto"><div><h2 className="text-2xl font-black text-white">Flujo de caja</h2><p className="text-sm mt-1" style={{ color: "#8b90a0" }}>{period.codigo_periodo} · todo el movimiento se asume en efectivo</p></div><section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">{cards.map(([label, value, color]) => <div key={label} className="rounded-2xl p-5" style={{ background: "rgba(30,32,36,.5)", border: "1px solid rgba(65,71,85,.3)" }}><p className="text-[10px] uppercase tracking-widest" style={{ color: "#8b90a0" }}>{label}</p><p className="text-xl font-black mt-2" style={{ color }}>{value}</p></div>)}</section><PendingOrders orders={pendientes.map((row) => ({ id: row.id, kilos: Number(row.kilos), compra: Number(row.monto_compra_total), tipo: row.tipo_operacion, cliente: row.cliente_proveedor, arrastrado: row.es_saldo_inicial }))} /></div>;
}
