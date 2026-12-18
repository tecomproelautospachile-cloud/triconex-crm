
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        setError("Correo o contraseña incorrectos.");
        return;
      }

      const { data: admin, error: adminError } = await supabase.from("crm_settings").select("id").eq("id", 1).maybeSingle();
      if (adminError || !admin) {
        await supabase.auth.signOut();
        setError("Esta cuenta no tiene acceso de administrador.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("No pudimos conectar con el servicio de acceso. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordRecovery() {
    if (!email.trim()) {
      setError("Escribe tu correo electrónico primero.");
      return;
    }

    setError("");
    setNotice("");
    setRecoveryLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        setError(error.message);
        return;
      }

      setNotice("Te enviamos un correo para recuperar tu contraseña. Revisa tu bandeja de entrada.");
    } catch {
      setError("No pudimos enviar el correo. Intenta nuevamente.");
    } finally {
      setRecoveryLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#070b14] flex items-center justify-center p-6">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md rounded-2xl border border-blue-900/40 bg-[#101827] p-8 shadow-2xl"
      >
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-widest text-white">
            TRICONEX
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Panel de administración
          </p>
        </div>

        <label htmlFor="email" className="mb-2 block text-sm text-slate-300">
          Correo electrónico
        </label>

        <input
          id="email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-5 w-full rounded-lg border border-slate-700 bg-[#080e19] p-3 text-white outline-none focus:border-blue-500"
          placeholder="admin@triconex.cl"
        />

        <label htmlFor="password" className="mb-2 block text-sm text-slate-300">
          Contraseña
        </label>

        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-3 w-full rounded-lg border border-slate-700 bg-[#080e19] p-3 text-white outline-none focus:border-blue-500"
          placeholder="Tu contraseña"
        />

        <div className="mb-5 text-right">
          <button
            type="button"
            onClick={handlePasswordRecovery}
            disabled={recoveryLoading}
            className="text-sm text-blue-400 hover:text-blue-300 disabled:opacity-50"
          >
            {recoveryLoading
              ? "Enviando..."
              : "¿Olvidaste tu contraseña?"}
          </button>
        </div>

        {error && (
          <p role="alert" className="mb-4 text-sm text-red-400">
            {error}
          </p>
        )}
        {notice && <p role="status" className="mb-4 text-sm text-emerald-300">{notice}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? "Ingresando..." : "Iniciar sesión"}
        </button>

        <p className="mt-6 text-center text-xs text-slate-500">
          Acceso privado · TRICONEX
        </p>
      </form>
    </main>
  );
}
