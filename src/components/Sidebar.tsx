"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Role } from "@/lib/types";

interface NavItem {
  label: string;
  icon: string;
  href: string;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", icon: "dashboard", href: "/dashboard", roles: ["admin", "uploader", "investor"] },
  { label: "Consolidado", icon: "table_view", href: "/dashboard/pedidos", roles: ["admin", "uploader"] },
  { label: "Flujo de Caja", icon: "account_balance_wallet", href: "/dashboard/caja", roles: ["admin", "uploader"] },
  { label: "Análisis", icon: "leaderboard", href: "/dashboard/analisis", roles: ["admin"] },
  { label: "Inversores", icon: "group", href: "/dashboard/inversores", roles: ["admin", "investor"] },
  { label: "Configuración", icon: "settings", href: "/dashboard/configuracion", roles: ["admin"] },
];

interface SidebarProps {
  userRole: Role;
  userName: string;
}

export default function Sidebar({ userRole, userName }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const filtered = NAV_ITEMS.filter((item) => item.roles.includes(userRole));

  return (
    <aside className="fixed left-0 top-0 h-full w-[280px] hidden lg:flex flex-col z-50"
      style={{ background: "rgba(9,11,14,0.85)", backdropFilter: "blur(24px)", borderRight: "1px solid rgba(65,71,85,0.25)", boxShadow: "20px 0 48px rgba(0,0,0,0.5)" }}>
      {/* Brand */}
      <div className="px-8 py-7 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "linear-gradient(135deg,#4b8eff,#00a572)" }}>
          <span className="material-symbols-outlined text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>recycling</span>
        </div>
        <div>
          <h1 className="text-lg font-black text-white tracking-tighter uppercase leading-none">Metaly</h1>
          <p className="text-[10px] uppercase tracking-widest font-semibold mt-0.5" style={{ color: "#8b90a0" }}></p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {filtered.map((item) => {
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 group`}
              style={active
                ? { background: "rgba(75,142,255,0.12)", color: "#adc6ff", borderRight: "2px solid #4b8eff" }
                : { color: "#8b90a0" }
              }
            >
              <span className="material-symbols-outlined text-xl transition-all" style={active ? { fontVariationSettings: "'FILL' 1", color: "#adc6ff" } : {}}>
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User + Logout */}
      <div className="px-4 py-6" style={{ borderTop: "1px solid rgba(65,71,85,0.25)" }}>
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl mb-3" style={{ background: "rgba(30,32,36,0.5)" }}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm" style={{ background: "linear-gradient(135deg,#4b8eff,#00a572)", color: "#fff" }}>
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white truncate">{userName}</p>
            <p className="text-[10px] uppercase tracking-widest" style={{ color: "#4edea3" }}>{userRole}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 py-2.5 px-4 rounded-xl text-sm font-medium transition-all hover:text-white"
          style={{ color: "#8b90a0" }}
        >
          <span className="material-symbols-outlined text-xl">logout</span>
          Cerrar Sesión
        </button>
      </div>
    </aside>
  );
}
