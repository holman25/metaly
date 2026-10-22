import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

const cop = (value: number) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(value);

export default async function AnalisisPage() {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) redirect("/login"); if (profile?.rol !== "ADMIN") redirect("/dashboard");
  const [{ data: orders }, { data: expenses }, { data: periods }] = await Promise.all([supabase.from("pedidos").select("kilos,monto_compra_total,monto_venta_total,ganancia_bruta,estado,es_saldo_inicial"), supabase.from("gastos_perdidas").select("monto"), supabase.from("periodos_caja").select("id,estado,fondo_inicial,efectivo_teorico,efectivo_real_fisico,diferencia_faltante,fecha_cierre").order("fecha_inicio", { ascending: false })]);
  const completed = (orders ?? []).filter((item) => item.estado === "COMPLETADO");
  const pending = (orders ?? []).filter((item) => item.estado === "PENDIENTE");
  const gross = completed.reduce((sum, item) => sum + Number(item.ganancia_bruta ?? 0), 0);
  const gastos = (expenses ?? []).reduce((sum, item) => sum + Number(item.monto), 0);
  const net = gross - gastos;
  const purchases = (orders ?? []).filter((item) => !item.es_saldo_inicial).reduce((sum, item) => sum + Number(item.monto_compra_total), 0);
  const sales = completed.reduce((sum, item) => sum + Number(item.monto_venta_total ?? 0), 0);
  const kilos = (orders ?? []).reduce((sum, item) => sum + Number(item.kilos), 0);
  const fund = Number((periods ?? [])[0]?.fondo_inicial ?? 0);
  const roi = fund > 0 ? net / fund * 100 : 0;
  const discrepancies = (periods ?? []).filter((period) => period.estado === "CERRADO").reduce((sum, period) => sum + Math.abs(Number(period.diferencia_faltante ?? 0)), 0);
  const cards = [["Utilidad neta realizada", cop(net), "#4edea3"], ["Ventas cobradas", cop(sales), "#adc6ff"], ["Capital pendiente", cop(pending.reduce((sum, item) => sum + Number(item.monto_compra_total), 0)), "#ffb95f"], ["ROI sobre fondo actual", `${roi.toFixed(2)}%`, "#c9b6ff"]] as const;
  return <div className="space-y-8 max-w-[1300px] mx-auto"><div><h2 className="text-2xl font-black text-white">Análisis financiero</h2><p className="text-sm mt-1" style={{ color: "#8b90a0" }}>Solo separa dinero realizado, dinero por cobrar y diferencias de cierre.</p></div><section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">{cards.map(([label, value, color]) => <div key={label} className="rounded-2xl p-6" style={{ background: "rgba(30,32,36,.5)", border: "1px solid rgba(65,71,85,.3)" }}><p className="text-xs uppercase tracking-widest" style={{ color: "#8b90a0" }}>{label}</p><p className="text-2xl font-black mt-2" style={{ color }}>{value}</p></div>)}</section><section className="grid grid-cols-1 lg:grid-cols-2 gap-5"><div className="rounded-2xl p-6 space-y-3" style={{ background: "rgba(30,32,36,.5)", border: "1px solid rgba(65,71,85,.3)" }}><h3 className="font-bold text-white">Conciliación acumulada</h3>{[["Compras pagadas", purchases], ["Ganancia bruta de ventas cobradas", gross], ["Gastos y pérdidas", -gastos], ["Utilidad neta", net], ["Volumen total", kilos]].map(([label, value]) => <div key={String(label)} className="flex justify-between text-sm"><span style={{ color: "#8b90a0" }}>{label}</span><strong className="text-white">{label === "Volumen total" ? `${Number(value).toLocaleString("es-CO")} kg` : cop(Number(value))}</strong></div>)}</div><div className="rounded-2xl p-6 space-y-3" style={{ background: "rgba(30,32,36,.5)", border: "1px solid rgba(65,71,85,.3)" }}><h3 className="font-bold text-white">Control de cierres</h3><p className="text-sm" style={{ color: "#8b90a0" }}>Diferencias absolutas acumuladas: <strong className="text-white">{cop(discrepancies)}</strong></p><p className="text-sm" style={{ color: "#8b90a0" }}>{(periods ?? []).filter((period) => period.estado === "CERRADO").length} períodos cerrados. Cada cierre conserva efectivo esperado, físico y diferencia.</p><a className="inline-flex rounded-xl px-5 py-3 text-sm font-bold" style={{ background: "#4b8eff", color: "white" }} href="/api/reportes">Descargar CSV auditable</a></div></section></div>;
}
