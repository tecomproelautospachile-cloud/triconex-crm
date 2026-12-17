"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        setError("Correo o contraseña incorrectos.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("No pudimos conectar con el sistema. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#070b14] flex items-center justify-center p-6">
      <form onSubmit={handleLogin} className="w-full max-w-md rounded-2xl border border-blue-900/40 bg-[#101827] p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-widest text-white">TRICONEX CRM</h1>
          <p className="mt-2 text-sm text-slate-400">Acceso al sistema</p>
        </div>
        <label className="mb-2 block text-sm text-slate-300">Correo del administrador</label>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo autorizado" className="mb-5 w-full rounded-lg border border-slate-700 bg-[#080e19] p-3 text-white outline-none focus:border-blue-500" autoComplete="username" />
        <label className="mb-2 block text-sm text-slate-300">Contraseña</label>
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mb-5 w-full rounded-lg border border-slate-700 bg-[#080e19] p-3 text-white outline-none focus:border-blue-500" autoComplete="current-password" />
        {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50">{loading ? "Ingresando..." : "Iniciar sesión"}</button>
        <p className="mt-5 text-center text-sm"><Link href="/reset-password" className="text-blue-400 hover:text-blue-300">Recuperar contraseña</Link></p>
        <p className="mt-6 text-center text-xs text-slate-500">Acceso privado · TRICONEX</p>
      </form>
    </main>
  );
}
