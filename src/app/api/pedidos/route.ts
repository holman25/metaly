import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { calculatePedido } from "@/lib/domain";

export async function GET() {
  const { supabase, user } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const { data, error } = await supabase.from("pedidos").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (profile?.rol !== "ADMIN") return NextResponse.json({ error: "Solo un administrador puede registrar pedidos" }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || !["ESTANDAR", "ESPECIAL"].includes(String(body.tipoOperacion))) return NextResponse.json({ error: "Tipo de operación inválido" }, { status: 400 });
  const input = {
    tipoOperacion: String(body.tipoOperacion) as "ESTANDAR" | "ESPECIAL",
    kilos: Number(body.kilos), precioCompraUnitario: body.precioCompraUnitario == null ? null : Number(body.precioCompraUnitario),
    precioVentaUnitario: body.precioVentaUnitario == null || body.precioVentaUnitario === "" ? null : Number(body.precioVentaUnitario),
    montoCompraTotal: body.montoCompraTotal == null ? null : Number(body.montoCompraTotal), montoVentaTotal: body.montoVentaTotal == null || body.montoVentaTotal === "" ? null : Number(body.montoVentaTotal),
  };
  if (!Number.isFinite(input.kilos) || input.kilos < 0) return NextResponse.json({ error: "Kilos inválidos" }, { status: 400 });
  const { data: periodo } = await supabase.from("periodos_caja").select("id").eq("estado", "ABIERTO").single<{ id: string }>();
  if (!periodo) return NextResponse.json({ error: "No existe un período de caja abierto" }, { status: 409 });
  const calculated = calculatePedido(input);
  const { data, error } = await supabase.from("pedidos").insert({ periodo_id: periodo.id, tipo_operacion: input.tipoOperacion, kilos: input.kilos, precio_compra_unitario: input.precioCompraUnitario, precio_venta_unitario: input.precioVentaUnitario, monto_compra_total: calculated.montoCompraTotal, monto_venta_total: calculated.montoVentaTotal, ganancia_bruta: calculated.gananciaBruta, estado: calculated.estado, cliente_proveedor: body.clienteProveedor ?? null }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data }, { status: 201 });
}

