import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import BottomNav from "@/components/BottomNav";
import { getCurrentUser } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await getCurrentUser();
  if (!user) redirect("/login");
  if (!profile) return <div className="min-h-screen flex items-center justify-center text-white">La cuenta no está habilitada para Metaly. Contacta al administrador.</div>;
  const userRole = profile.rol === "ADMIN" ? "admin" : "investor";
  const nombreUsuario = profile.nombre_completo || "Usuario";
  return <div className="flex min-h-screen" style={{ backgroundColor: "#111317" }}><Sidebar userRole={userRole} userName={nombreUsuario} /><main className="flex-1 lg:pl-[280px] flex flex-col min-h-screen"><header className="sticky top-0 z-40 flex items-center justify-between px-6 h-16 shrink-0" style={{ background: "rgba(17,19,23,.8)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(65,71,85,.25)" }}><div className="text-sm" style={{ color: "#8b90a0" }}>Metaly · operación en efectivo</div><div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs" style={{ background: "linear-gradient(135deg,#4b8eff,#00a572)", color: "#fff" }}>{nombreUsuario.charAt(0).toUpperCase()}</div></header><div className="flex-1 p-6 lg:p-8">{children}</div><div className="h-20 lg:hidden" /></main><BottomNav userRole={userRole} /></div>;
}
