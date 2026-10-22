export const FONDO_INICIAL = 15_000_000;

export type TipoOperacion = "ESTANDAR" | "ESPECIAL";
export type PedidoEstado = "COMPLETADO" | "PENDIENTE";

export interface PedidoInput {
  tipoOperacion: TipoOperacion;
  kilos: number;
  precioCompraUnitario?: number | null;
  precioVentaUnitario?: number | null;
  montoCompraTotal?: number | null;
  montoVentaTotal?: number | null;
}

export function calculatePedido(input: PedidoInput) {
  const compra = input.tipoOperacion === "ESPECIAL"
    ? input.montoCompraTotal ?? 0
    : input.kilos * (input.precioCompraUnitario ?? 0);
  const venta = input.tipoOperacion === "ESPECIAL"
    ? input.montoVentaTotal ?? null
    : input.precioVentaUnitario == null ? null : input.kilos * input.precioVentaUnitario;
  const completed = venta !== null;
  return {
    montoCompraTotal: roundMoney(compra),
    montoVentaTotal: venta === null ? null : roundMoney(venta),
    gananciaBruta: venta === null ? null : roundMoney(venta - compra),
    estado: (completed ? "COMPLETADO" : "PENDIENTE") as PedidoEstado,
  };
}

export function calculateCash(fondoInicial: number, pedidos: Array<{ montoCompraTotal: number }>, gastos: number[]) {
  const egresos = pedidos.reduce((sum, pedido) => sum + pedido.montoCompraTotal, 0) + gastos.reduce((sum, value) => sum + value, 0);
  return { egresos: roundMoney(egresos), efectivoTeorico: roundMoney(fondoInicial - egresos) };
}

export function roundMoney(value: number) { return Math.round((value + Number.EPSILON) * 100) / 100; }

