"use client";

interface StatCardProps {
  label: string;
  value: string;
  icon: string;
  color: "blue" | "green" | "amber" | "red";
  badge?: string;
  badgeLabel?: string;
}

const colors = {
  blue:  { icon: "#adc6ff", glow: "rgba(75,142,255,0.08)",  badge: "rgba(75,142,255,0.12)",  badgeText: "#adc6ff" },
  green: { icon: "#4edea3", glow: "rgba(78,222,163,0.08)",  badge: "rgba(78,222,163,0.12)",  badgeText: "#4edea3" },
  amber: { icon: "#ffb95f", glow: "rgba(255,185,95,0.08)",  badge: "rgba(255,185,95,0.12)",  badgeText: "#ffb95f" },
  red:   { icon: "#ffb4ab", glow: "rgba(255,180,171,0.08)", badge: "rgba(255,180,171,0.12)", badgeText: "#ffb4ab" },
};

export default function StatCard({ label, value, icon, color, badge, badgeLabel }: StatCardProps) {
  const c = colors[color];
  return (
    <div className="relative overflow-hidden rounded-2xl p-6 group" style={{
      background: "rgba(30,32,36,0.5)",
      backdropFilter: "blur(20px)",
      border: "1px solid rgba(65,71,85,0.3)",
      transition: "border-color 0.2s",
    }}>
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#8b90a0" }}>{label}</span>
          <span className="material-symbols-outlined text-xl" style={{ color: c.icon, fontVariationSettings: "'FILL' 1" }}>{icon}</span>
        </div>
        <p className="text-3xl font-black text-white mb-3 tracking-tight">{value}</p>
        {badge && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: c.badge, color: c.badgeText }}>{badge}</span>
            {badgeLabel && <span className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: "#8b90a0" }}>{badgeLabel}</span>}
          </div>
        )}
      </div>
      {/* glow blob */}
      <div className="absolute bottom-0 right-0 w-28 h-28 rounded-full blur-3xl pointer-events-none" style={{ background: c.glow }} />
    </div>
  );
}
