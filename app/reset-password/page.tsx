
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setMessage(error.message);
        return;
      }

      setMessage("¡Contraseña actualizada correctamente!");
      setTimeout(() => {
        router.replace("/login");
      }, 1800);
    } catch {
      setMessage("No pudimos actualizar la contraseña. Abre de nuevo el enlace del correo e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080d18] px-4 text-white">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111d30] p-8"
      >
        <h1 className="text-2xl font-black text-center">
          <span className="text-blue-400">TRI</span>CONEX
        </h1>

        <h2 className="mt-8 text-xl font-bold">
          Recuperar contraseña
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Escribe tu nueva contraseña para acceder al CRM.
        </p>

        <label className="mt-6 block text-sm">
          Nueva contraseña
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#080d18] px-4 py-3 outline-none focus:border-blue-500"
          />
        </label>

        <label className="mt-4 block text-sm">
          Confirmar contraseña
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#080d18] px-4 py-3 outline-none focus:border-blue-500"
          />
        </label>

        {message && (
          <p className="mt-4 rounded-xl bg-[#080d18] p-3 text-sm">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-4 font-bold hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? "Actualizando..." : "Guardar nueva contraseña"}
        </button>
      </form>
    </main>
  );
}
