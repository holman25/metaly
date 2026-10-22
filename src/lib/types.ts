export type Role = "admin" | "uploader" | "investor";
export type AppRole = "ADMIN" | "INVERSOR";

export interface UserProfile {
  id: string;
  nombre_completo: string;
  email: string;
  rol: AppRole;
  porcentaje_participacion: number;
  estado: boolean;
}

export interface PeriodoCaja {
  id: string;
  codigo_periodo: string;
  fecha_inicio: string;
  fecha_cierre: string | null;
  fondo_inicial: number;
  efectivo_teorico: number | null;
  efectivo_real_fisico: number | null;
  diferencia_faltante: number | null;
  estado: "ABIERTO" | "CERRADO";
}

export interface Pedido {
  id: string;
  periodo_id: string;
  tipo_operacion: "ESTANDAR" | "ESPECIAL";
  kilos: number;
  precio_compra_unitario: number | null;
  precio_venta_unitario: number | null;
  monto_compra_total: number;
  monto_venta_total: number | null;
  ganancia_bruta: number | null;
  cliente_proveedor: string | null;
  es_saldo_inicial: boolean;
  estado: "COMPLETADO" | "PENDIENTE";
  created_at: string;
}

export interface Profile {
  id: string;
  nombre: string;
  role: Role;
  investment_amount: number;
  created_at: string;
}

export interface Factura {
  id: string;
  kilos_comprados: number;
  valor_unidad_compra: number;
  valor_unidad_venta: number;
  estado: "pendiente" | "cobrada";
  fecha: string;
  created_by: string;
}

export interface Cierre {
  id: string;
  fecha_inicio: string;
  fecha_fin: string;
  total_ganancia_neta: number;
  created_at: string;
}
