import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { calculatePedido } from "@/lib/domain";

export async function POST(request: Request) {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (profile?.rol !== "ADMIN") return NextResponse.json({ error: "Solo un administrador puede guardar consolidados" }, { status: 403 });
  const body = await request.json().catch(() => null) as { pedidos?: unknown; gastos?: unknown; loteId?: unknown } | null;
  if (!body || !Array.isArray(body.pedidos) || !Array.isArray(body.gastos)) return NextResponse.json({ error: "El consolidado debe incluir pedidos y gastos" }, { status: 400 });
  if (typeof body.loteId !== "string" || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(body.loteId)) return NextResponse.json({ error: "El identificador del lote no es válido" }, { status: 400 });
  const { data: periodo } = await supabase.from("periodos_caja").select("id").eq("estado", "ABIERTO").single<{ id: string }>();
  if (!periodo) return NextResponse.json({ error: "No existe un período abierto" }, { status: 409 });
  const pedidos = body.pedidos.map((item) => {
    const row = item as Record<string, unknown>;
    const tipoOperacion = row.tipoOperacion === "ESPECIAL" ? "ESPECIAL" : "ESTANDAR";
    const calculated = calculatePedido({ tipoOperacion, kilos: Number(row.kilos), precioCompraUnitario: row.precioCompraUnitario == null ? null : Number(row.precioCompraUnitario), precioVentaUnitario: row.precioVentaUnitario == null || row.precioVentaUnitario === "" ? null : Number(row.precioVentaUnitario), montoCompraTotal: row.montoCompraTotal == null ? null : Number(row.montoCompraTotal), montoVentaTotal: row.montoVentaTotal == null || row.montoVentaTotal === "" ? null : Number(row.montoVentaTotal) });
    if (!Number.isFinite(Number(row.kilos)) || Number(row.kilos) < 0) throw new Error("Hay una fila con kilos inválidos");
    return { tipoOperacion, kilos: Number(row.kilos), precioCompraUnitario: row.precioCompraUnitario, precioVentaUnitario: row.precioVentaUnitario, montoCompraTotal: calculated.montoCompraTotal, montoVentaTotal: calculated.montoVentaTotal, gananciaBruta: calculated.gananciaBruta, estado: calculated.estado, clienteProveedor: row.clienteProveedor ?? null, formulaKilos: row.formulaKilos ?? null, formulaCompra: row.formulaCompra ?? null, formulaVenta: row.formulaVenta ?? null };
  });
  const gastos = body.gastos.map((item) => { const row = item as Record<string, unknown>; const monto = Number(row.monto); if (!row.concepto || !Number.isFinite(monto) || monto < 0) throw new Error("Hay un gasto inválido"); return { concepto: String(row.concepto).slice(0, 200), monto, formulaMonto: row.formulaMonto ?? null }; });
  try {
    const { data, error } = await supabase.rpc("guardar_consolidado", { p_periodo_id: periodo.id, p_lote_id: body.loteId, p_pedidos: pedidos, p_gastos: gastos });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Datos inválidos" }, { status: 400 }); }
}
