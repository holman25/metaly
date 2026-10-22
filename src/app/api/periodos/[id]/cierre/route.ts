import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request, context: RouteContext<"/api/periodos/[id]/cierre">) {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (profile?.rol !== "ADMIN") return NextResponse.json({ error: "Solo un administrador puede cerrar períodos" }, { status: 403 });
  const { id } = await context.params;
  const body = await request.json().catch(() => ({})) as { efectivoRealFisico?: unknown };
  const real = Number(body.efectivoRealFisico);
  if (!Number.isFinite(real) || real < 0) return NextResponse.json({ error: "El efectivo físico contado es obligatorio" }, { status: 400 });
  const { data: periodo } = await supabase.from("periodos_caja").select("*").eq("id", id).eq("estado", "ABIERTO").single();
  if (!periodo) return NextResponse.json({ error: "Período abierto no encontrado" }, { status: 404 });
  const { data, error } = await supabase.rpc("cerrar_periodo", { p_periodo_id: id, p_efectivo_real_fisico: real });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data, pendientesMigrados: data?.pendientesMigrados ?? 0 });
}
