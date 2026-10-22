import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const { supabase, user } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const { data, error } = await supabase.from("periodos_caja").select("*").order("fecha_inicio", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST() {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (profile?.rol !== "ADMIN") return NextResponse.json({ error: "Solo un administrador puede abrir períodos" }, { status: 403 });
  const { data: open } = await supabase.from("periodos_caja").select("id").eq("estado", "ABIERTO").maybeSingle();
  if (open) return NextResponse.json({ error: "Ya existe un período abierto" }, { status: 409 });
  const code = `PER-${new Date().toISOString().slice(0, 10)}`;
  const { data, error } = await supabase.from("periodos_caja").insert({ codigo_periodo: code, fondo_inicial: 15000000 }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}

