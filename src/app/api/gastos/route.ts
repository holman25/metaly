import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request) {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (profile?.rol !== "ADMIN") return NextResponse.json({ error: "Solo un administrador puede registrar gastos" }, { status: 403 });
  const body = await request.json().catch(() => null) as { concepto?: unknown; monto?: unknown } | null;
  const monto = Number(body?.monto);
  if (!body?.concepto || !Number.isFinite(monto) || monto < 0) return NextResponse.json({ error: "Concepto y monto válidos son obligatorios" }, { status: 400 });
  const { data: periodo } = await supabase.from("periodos_caja").select("id").eq("estado", "ABIERTO").single<{ id: string }>();
  if (!periodo) return NextResponse.json({ error: "No existe un período abierto" }, { status: 409 });
  const { data, error } = await supabase.from("gastos_perdidas").insert({ periodo_id: periodo.id, concepto: String(body.concepto).slice(0, 200), monto }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}

