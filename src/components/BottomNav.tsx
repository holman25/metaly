"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import type { Role } from "@/lib/types";

const BOTTOM_NAV = [
  { label: "Inicio", icon: "home", href: "/dashboard", roles: ["admin", "uploader", "investor"] as Role[] },
  { label: "Consolidado", icon: "table_view", href: "/dashboard/pedidos", roles: ["admin", "uploader"] as Role[] },
  { label: "Caja", icon: "account_balance_wallet", href: "/dashboard/caja", roles: ["admin", "uploader"] as Role[] },
  { label: "Perfil", icon: "person", href: "/dashboard/perfil", roles: ["admin", "uploader", "investor"] as Role[] },
];

export default function BottomNav({ userRole }: { userRole: Role }) {
  const pathname = usePathname();
  const filtered = BOTTOM_NAV.filter((item) => item.roles.includes(userRole));

  return (
    <nav className="lg:hidden fixed bottom-0 w-full z-50 flex justify-around items-center h-20 px-2 pb-safe" style={{
      background: "rgba(9,11,14,0.92)",
      backdropFilter: "blur(24px)",
      borderTop: "1px solid rgba(65,71,85,0.3)",
      boxShadow: "0 -10px 30px rgba(0,0,0,0.5)"
    }}>
      {filtered.map((item) => {
        const active = pathname === item.href;
        return (
          <Link key={item.href} href={item.href}
            className="flex flex-col items-center justify-center gap-1 px-4 py-2 rounded-xl transition-all"
            style={active ? { color: "#adc6ff" } : { color: "#8b90a0" }}>
            <span className="material-symbols-outlined text-2xl" style={active ? { fontVariationSettings: "'FILL' 1" } : {}}>
              {item.icon}
            </span>
            <span className="text-[9px] font-bold uppercase tracking-wider">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
