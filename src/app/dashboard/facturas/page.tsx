import { redirect } from "next/navigation";

// El modelo de facturas individuales fue reemplazado por el consolidado tipo Excel.
export default function FacturasPage() { redirect("/dashboard/pedidos"); }
