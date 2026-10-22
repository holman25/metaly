import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function PerfilPage() {
  const { user, profile } = await getCurrentUser();
  if (!user) redirect("/login");
  return <div className="max-w-2xl mx-auto space-y-8"><div><h2 className="text-2xl font-black text-white">Mi perfil</h2><p className="text-sm mt-1" style={{ color: "#8b90a0" }}>Información de la cuenta autenticada</p></div><div className="rounded-2xl p-6 space-y-4" style={{ background: "rgba(30,32,36,.5)", border: "1px solid rgba(65,71,85,.3)" }}><p className="text-white"><span style={{ color: "#8b90a0" }}>Correo: </span>{user.email}</p><p className="text-white"><span style={{ color: "#8b90a0" }}>Rol: </span>{profile?.rol ?? "Sin perfil operativo"}</p><p className="text-white"><span style={{ color: "#8b90a0" }}>Participación: </span>{profile ? `${profile.porcentaje_participacion}%` : "—"}</p></div></div>;
}

