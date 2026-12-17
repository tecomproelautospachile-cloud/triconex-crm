"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [recovery, setRecovery] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (active && event === "PASSWORD_RECOVERY") setRecovery(true);
    });

    async function initializeRecovery() {
      const url = new URL(window.location.href);
      const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
      const code = url.searchParams.get("code");

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (!active) return;
        if (exchangeError) {
          setError("El enlace de recuperación venció o ya fue utilizado. Solicita uno nuevo desde esta pantalla.");
          setRecovery(false);
          return;
        }
        url.searchParams.delete("code");
        window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
        setRecovery(true);
        return;
      }

      if (hash.has("access_token") || hash.get("type") === "recovery" || url.searchParams.get("type") === "recovery") {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        if (data.session) setRecovery(true);
      }
    }

    void initializeRecovery();
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function requestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage(""); setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      // Always return to the deployed CRM, even when a reset is requested from localhost.
      redirectTo: "https://triconex-crm.vercel.app/reset-password",
    });
    setLoading(false);
    if (error) { setError("No se pudo enviar el correo. Intenta nuevamente."); return; }
    setMessage("Si el correo corresponde a una cuenta, recibirás un enlace para crear una nueva contraseña.");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    if (password.length < 10) { setError("La contraseña debe tener al menos 10 caracteres."); return; }
    if (password !== confirm) { setError("Las contraseñas no coinciden."); return; }
    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updateError) { setError("No se pudo actualizar la contraseña. Solicita un nuevo enlace de recuperación."); return; }
    setMessage("Contraseña actualizada. Ya puedes ingresar al CRM.");
    window.setTimeout(() => { router.replace("/login"); router.refresh(); }, 1200);
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#070b14] p-6 text-white">
    {!recovery ? <form onSubmit={requestReset} className="w-full max-w-md rounded-2xl border border-blue-900/40 bg-[#101827] p-8 shadow-2xl">
      <h1 className="text-center text-2xl font-bold tracking-widest">TRICONEX</h1>
      <p className="mb-8 mt-2 text-center text-sm text-slate-400">Recuperar acceso</p>
      <label className="mb-2 block text-sm text-slate-300">Correo del administrador</label>
      <input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mb-5 w-full rounded-lg border border-slate-700 bg-[#080e19] p-3 text-white" />
      {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}
      {message && <p role="status" className="mb-4 text-sm text-emerald-300">{message}</p>}
      <button disabled={loading} className="w-full rounded-lg bg-blue-600 p-3 font-semibold disabled:opacity-50">{loading?"Enviando…":"Enviar enlace de recuperación"}</button>
    </form> : <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-blue-900/40 bg-[#101827] p-8 shadow-2xl">
      <h1 className="text-center text-2xl font-bold tracking-widest">TRICONEX</h1>
      <p className="mb-8 mt-2 text-center text-sm text-slate-400">Crear nueva contraseña</p>
      <label className="mb-2 block text-sm text-slate-300">Nueva contraseña</label>
      <input type="password" required minLength={10} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="mb-5 w-full rounded-lg border border-slate-700 bg-[#080e19] p-3 text-white" />
      <label className="mb-2 block text-sm text-slate-300">Repetir contraseña</label>
      <input type="password" required minLength={10} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} className="mb-5 w-full rounded-lg border border-slate-700 bg-[#080e19] p-3 text-white" />
      {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}
      {message && <p role="status" className="mb-4 text-sm text-emerald-300">{message}</p>}
      <button disabled={loading} className="w-full rounded-lg bg-blue-600 p-3 font-semibold disabled:opacity-50">{loading?"Actualizando…":"Guardar contraseña"}</button>
    </form>}
  </main>;
}
