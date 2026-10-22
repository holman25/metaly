import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { calculatePedido } from "@/lib/domain";

export async function PATCH(request: Request, context: RouteContext<"/api/pedidos/[id]">) {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (profile?.rol !== "ADMIN") return NextResponse.json({ error: "Solo un administrador puede editar pedidos" }, { status: 403 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  const { data: current } = await supabase.from("pedidos").select("*").eq("id", id).single();
  if (!current) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  const tipoOperacion = (body.tipoOperacion ?? current.tipo_operacion) as "ESTANDAR" | "ESPECIAL";
  const calculated = calculatePedido({ tipoOperacion, kilos: Number(body.kilos ?? current.kilos), precioCompraUnitario: body.precioCompraUnitario === undefined ? current.precio_compra_unitario : Number(body.precioCompraUnitario), precioVentaUnitario: body.precioVentaUnitario === undefined ? current.precio_venta_unitario : body.precioVentaUnitario === null || body.precioVentaUnitario === "" ? null : Number(body.precioVentaUnitario), montoCompraTotal: body.montoCompraTotal === undefined ? current.monto_compra_total : Number(body.montoCompraTotal), montoVentaTotal: body.montoVentaTotal === undefined ? current.monto_venta_total : body.montoVentaTotal === null || body.montoVentaTotal === "" ? null : Number(body.montoVentaTotal) });
  const { data, error } = await supabase.from("pedidos").update({ tipo_operacion: tipoOperacion, kilos: Number(body.kilos ?? current.kilos), precio_compra_unitario: body.precioCompraUnitario === undefined ? current.precio_compra_unitario : body.precioCompraUnitario, precio_venta_unitario: body.precioVentaUnitario === undefined ? current.precio_venta_unitario : body.precioVentaUnitario, monto_compra_total: calculated.montoCompraTotal, monto_venta_total: calculated.montoVentaTotal, ganancia_bruta: calculated.gananciaBruta, estado: calculated.estado }).eq("id", id).eq("periodo_id", current.periodo_id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ data });
}

