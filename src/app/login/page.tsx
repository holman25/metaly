"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError("Credenciales incorrectas. Verifica tu correo y contraseña.");
      setLoading(false);
    } else {
      router.push("/dashboard");
      router.refresh();
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden" style={{ backgroundColor: "#0c0e12" }}>
      {/* Background mesh */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: "radial-gradient(at 0% 0%, rgba(75,142,255,0.10) 0,transparent 55%), radial-gradient(at 100% 100%, rgba(78,222,163,0.07) 0,transparent 55%)"
      }} />
      <div className="absolute inset-0 pointer-events-none opacity-30" style={{
        backgroundImage: "linear-gradient(rgba(255,255,255,0.02) 1px,transparent 1px), linear-gradient(90deg,rgba(255,255,255,0.02) 1px,transparent 1px)",
        backgroundSize: "40px 40px"
      }} />

      {/* Blobs */}
      <div className="absolute top-1/4 -left-24 w-96 h-96 rounded-full blur-[130px] pointer-events-none" style={{ background: "rgba(75,142,255,0.12)" }} />
      <div className="absolute bottom-1/4 -right-24 w-80 h-80 rounded-full blur-[110px] pointer-events-none" style={{ background: "rgba(78,222,163,0.10)" }} />

      {/* Card */}
      <main className="relative z-10 w-full max-w-[440px]">
        {/* Brand */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-lg" style={{ background: "rgba(40,42,46,0.9)", border: "1px solid rgba(65,71,85,0.3)" }}>
            <span className="material-symbols-outlined text-4xl" style={{ color: "#adc6ff", fontVariationSettings: "'FILL' 1" }}>recycling</span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tighter uppercase mb-1">Metaly</h1>
        </div>

        {/* Form card */}
        <div className="rounded-2xl p-8 shadow-[0_24px_48px_rgba(0,0,0,0.5)]" style={{
          background: "rgba(30,32,36,0.6)",
          backdropFilter: "blur(24px)",
          border: "1px solid rgba(65,71,85,0.3)"
        }}>
          <header className="mb-6">
            <h2 className="text-xl font-semibold text-white mb-1">Bienvenido de nuevo</h2>
            <p className="text-sm" style={{ color: "#8b90a0" }}>Ingresa tus credenciales para continuar.</p>
          </header>

          <form className="space-y-5" onSubmit={handleLogin}>
            {/* Email */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-widest" style={{ color: "#c1c6d7" }} htmlFor="email">
                Correo Electrónico
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@empresa.com"
                className="w-full h-12 rounded-xl px-4 text-sm text-white transition-all duration-200 outline-none focus:ring-2"
                style={{
                  background: "rgba(12,14,18,0.8)",
                  border: "1px solid rgba(65,71,85,0.4)",
                  '--tw-ring-color': '#4b8eff',
                } as React.CSSProperties}
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-semibold uppercase tracking-widest" style={{ color: "#c1c6d7" }} htmlFor="password">
                  Contraseña
                </label>
                <a href="#" className="text-xs font-semibold transition-colors hover:underline" style={{ color: "#adc6ff" }}>
                  ¿Olvidaste?
                </a>
              </div>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-12 rounded-xl px-4 text-sm text-white transition-all duration-200 outline-none focus:ring-2"
                style={{
                  background: "rgba(12,14,18,0.8)",
                  border: "1px solid rgba(65,71,85,0.4)",
                  '--tw-ring-color': '#4b8eff',
                } as React.CSSProperties}
              />
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm" style={{ background: "rgba(147,0,10,0.2)", color: "#ffb4ab", border: "1px solid rgba(147,0,10,0.4)" }}>
                <span className="material-symbols-outlined text-base">error</span>
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] hover:shadow-[0_0_24px_rgba(173,198,255,0.25)] disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: "#adc6ff", color: "#002e69" }}
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-xl">progress_activity</span>
                  Ingresando...
                </>
              ) : (
                <>
                  Ingresar
                  <span className="material-symbols-outlined text-xl">arrow_forward</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t text-center" style={{ borderColor: "rgba(65,71,85,0.3)" }}>
            <p className="text-sm" style={{ color: "#8b90a0" }}>
              ¿Sin acceso?{" "}
              <a href="mailto:admin@metaly.co" className="font-bold hover:underline underline-offset-4" style={{ color: "#adc6ff" }}>
                Solicitar al administrador
              </a>
            </p>
          </div>
        </div>

        {/* Footer links */}
        <div className="mt-6 flex justify-center items-center gap-6">
          <a href="#" className="flex items-center gap-1 text-xs font-semibold uppercase tracking-widest transition-colors hover:text-white" style={{ color: "#8b90a0" }}>
            <span className="material-symbols-outlined text-sm">help</span> Soporte
          </a>
          <span className="w-1 h-1 rounded-full" style={{ background: "#414755" }} />
          <a href="#" className="flex items-center gap-1 text-xs font-semibold uppercase tracking-widest transition-colors hover:text-white" style={{ color: "#8b90a0" }}>
            <span className="material-symbols-outlined text-sm">verified_user</span> Seguridad
          </a>
        </div>
      </main>
    </div>
  );
}
