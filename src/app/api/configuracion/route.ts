import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (profile?.rol !== "ADMIN") return NextResponse.json({ error: "Solo un administrador puede ver la configuración" }, { status: 403 });
  const [{ data: socios, error }, { data: periodo }] = await Promise.all([supabase.from("users").select("id,nombre_completo,email,rol,porcentaje_participacion,estado").order("created_at"), supabase.from("periodos_caja").select("codigo_periodo,fondo_inicial").eq("estado", "ABIERTO").single()]);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data: { socios, periodo } });
}

export async function PATCH(request: Request) {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (profile?.rol !== "ADMIN") return NextResponse.json({ error: "Solo un administrador puede cambiar participaciones" }, { status: 403 });
  const body = await request.json().catch(() => null) as { participaciones?: { id: string; porcentaje: number }[] } | null;
  if (!body?.participaciones?.length) return NextResponse.json({ error: "No hay participaciones para guardar" }, { status: 400 });
  const total = body.participaciones.reduce((sum, item) => sum + Number(item.porcentaje), 0);
  if (!Number.isFinite(total) || total < 0 || total > 100.001 || body.participaciones.some((item) => !item.id || !Number.isFinite(Number(item.porcentaje)) || Number(item.porcentaje) < 0 || Number(item.porcentaje) > 100)) return NextResponse.json({ error: "Las participaciones deben estar entre 0% y 100% y sumar máximo 100%." }, { status: 400 });
  for (const item of body.participaciones) { const { error } = await supabase.from("users").update({ porcentaje_participacion: Number(item.porcentaje) }).eq("id", item.id); if (error) return NextResponse.json({ error: error.message }, { status: 400 }); }
  return NextResponse.json({ data: { total } });
}
