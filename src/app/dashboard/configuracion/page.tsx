import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ParticipationSettings from "@/components/ParticipationSettings";

const cop = (value: number) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(value);

export default async function ConfiguracionPage() {
  const { supabase, user, profile } = await getCurrentUser();
  if (!user) redirect("/login"); if (profile?.rol !== "ADMIN") redirect("/dashboard");
  const [{ data: partners }, { data: period }] = await Promise.all([supabase.from("users").select("id,nombre_completo,email,rol,porcentaje_participacion,estado").eq("estado", true).order("created_at"), supabase.from("periodos_caja").select("codigo_periodo,fondo_inicial").eq("estado", "ABIERTO").single()]);
  return <div className="max-w-4xl mx-auto space-y-8"><div><h2 className="text-2xl font-black text-white">Configuración</h2><p className="text-sm mt-1" style={{ color: "#8b90a0" }}>Parámetros y distribución protegidos de la operación.</p></div><div className="rounded-2xl p-6" style={{ background: "rgba(30,32,36,.5)", border: "1px solid rgba(65,71,85,.3)" }}><p className="text-xs uppercase tracking-widest" style={{ color: "#8b90a0" }}>Fondo de trabajo del período actual</p><p className="text-2xl font-black text-white mt-1">{cop(Number(period?.fondo_inicial ?? 0))}</p><p className="text-sm mt-2" style={{ color: "#8b90a0" }}>{period?.codigo_periodo ?? "Sin período abierto"}. El fondo del siguiente período será el efectivo físico confirmado en el cierre.</p></div><ParticipationSettings partners={(partners ?? []).map((partner) => ({ ...partner, porcentaje_participacion: Number(partner.porcentaje_participacion) }))} /><p className="text-xs" style={{ color: "#8b90a0" }}>La creación de nuevas cuentas se hace desde Supabase Auth; aquí solo se habilitan y distribuyen cuentas existentes. Cada cambio queda auditado.</p></div>;
}
