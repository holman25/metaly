import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const { supabase, user } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const { data, error } = await supabase.from("pedidos").select("created_at,tipo_operacion,kilos,monto_compra_total,monto_venta_total,ganancia_bruta,estado,es_saldo_inicial").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const rows = ["Fecha,Tipo,Kilos,Compra,Venta,Ganancia,Estado,Saldo inicial", ...(data ?? []).map((p) => [p.created_at, p.tipo_operacion, p.kilos, p.monto_compra_total, p.monto_venta_total ?? "", p.ganancia_bruta ?? "", p.estado, p.es_saldo_inicial].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","))];
  return new NextResponse("\ufeff" + rows.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=metaly-reporte.csv" } });
}

