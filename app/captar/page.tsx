"use client";
import { useEffect, useState, type FormEvent } from "react";

const endpoint = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/triconex-lead-intake`;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

type Contact = { name: string; whatsapp: string; url: string };
function sourceFromUrl(value: string): string | null {
  const source = value.toLowerCase();
  if (source === "fb" || source.includes("facebook")) return "facebook";
  if (source === "ig" || source.includes("instagram")) return "instagram";
  return ["whatsapp", "web", "referido", "otro"].includes(source) ? source : null;
}

export default function CapturePage() {
  const [f, setF] = useState({
    name: "", phone: "", comuna: "", direccion: "",
    service_type: "fibra_hogar", brand: "claro", source: "otro", notes: "", website: "",
  });
  const [consent, setConsent] = useState(false);
  const [campaignId, setCampaignId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [code, setCode] = useState("");
  const [contact, setContact] = useState<Contact | null>(null);

  const change = (key: keyof typeof f, value: string) => setF((previous) => ({ ...previous, [key]: value }));

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const incomingCampaignId = params.get("campaign_id") || "";
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(incomingCampaignId)) setCampaignId(incomingCampaignId);
    const rawSource = (params.get("utm_source") || params.get("source") || "").toLowerCase();
    const campaignSource = sourceFromUrl(rawSource);
    if (campaignSource) setF((previous) => ({ ...previous, source: campaignSource }));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setCode("");
    setContact(null);
    try {
      if (!publishableKey || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
        throw new Error("Formulario temporalmente no disponible. Intenta más tarde.");
      }
      const params = new URLSearchParams(window.location.search);
      const rawSource = (params.get("utm_source") || params.get("source") || "").toLowerCase();
      const campaignSource = sourceFromUrl(rawSource) ?? f.source;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: publishableKey },
        body: JSON.stringify({ ...f, source: campaignSource, consent, campaign_id: campaignId || null }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo registrar.");
      const leadCode = typeof result.lead_code === "string" ? result.lead_code : "";
      setCode(leadCode);
      setMessage("¡Solicitud recibida y registrada en TRICONEX! Tu solicitud quedó enrutada según la disponibilidad del equipo.");
      const number = typeof result.whatsapp_number === "string" ? result.whatsapp_number.replace(/\D/g, "") : "";
      if (number.length >= 8) {
        const text = `Hola, soy ${f.name}. Acabo de enviar una solicitud TRICONEX. Código: ${leadCode}. Teléfono: ${f.phone}. Servicio: ${f.service_type}. Marca: ${f.brand}. Comuna: ${f.comuna || "No indicada"}. ¿Me pueden ayudar, por favor?`;
        setContact({ name: result.contact_name || "Equipo TRICONEX", whatsapp: result.whatsapp_number, url: `https://wa.me/${number}?text=${encodeURIComponent(text)}` });
      }
      setF({
        name: "", phone: "", comuna: "", direccion: "", service_type: "fibra_hogar",
        brand: "claro", source: campaignSource, notes: "", website: "",
      });
      setConsent(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error inesperado.");
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-2 w-full rounded-xl border border-white/10 bg-[#0b1422] px-4 py-3 text-sm text-white";
  return (
    <main className="min-h-screen bg-[#080d18] px-4 py-10 text-white">
      <div className="mx-auto max-w-2xl">
        <header className="mb-8 text-center">
          <p className="text-3xl font-black tracking-widest"><span className="text-blue-400">TRI</span>CONEX</p>
          <p className="mt-2 text-xs tracking-[4px] text-slate-500">CONECTAMOS TU HOGAR</p>
          <h1 className="mt-8 text-3xl font-bold">Solicita tu servicio</h1>
          <p className="mt-2 text-sm text-slate-400">Completa tus datos y nuestro equipo te contactará.</p>
        </header>
        <form onSubmit={submit} className="rounded-3xl border border-white/10 bg-[#111d30] p-5 md:p-8">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-300">Nombre completo
              <input required minLength={2} maxLength={160} className={input} value={f.name} onChange={(e) => change("name", e.target.value)} />
            </label>
            <label className="text-sm text-slate-300">Teléfono
              <input required minLength={8} maxLength={40} className={input} value={f.phone} onChange={(e) => change("phone", e.target.value)} placeholder="+56 9..." />
            </label>
            <label className="text-sm text-slate-300">Comuna
              <input maxLength={120} className={input} value={f.comuna} onChange={(e) => change("comuna", e.target.value)} />
            </label>
            <label className="text-sm text-slate-300">Dirección
              <input maxLength={240} className={input} value={f.direccion} onChange={(e) => change("direccion", e.target.value)} />
            </label>
            <label className="text-sm text-slate-300">Marca
              <select className={input} value={f.brand} onChange={(e) => change("brand", e.target.value)}>
                <option value="claro">Claro</option><option value="vtr">VTR</option><option value="otra">Otra</option>
              </select>
            </label>
            <label className="text-sm text-slate-300">Servicio
              <select className={input} value={f.service_type} onChange={(e) => change("service_type", e.target.value)}>
                {Object.entries({ fibra_hogar: "Fibra hogar", movil: "Móvil", duo: "Dúo", trio: "Trío", otro: "Otro" }).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="text-sm text-slate-300">Origen
              <select className={input} value={f.source} onChange={(e) => change("source", e.target.value)}>
                {["facebook", "instagram", "whatsapp", "referido", "otro"].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="text-sm text-slate-300 md:col-span-2">Comentario
              <textarea maxLength={2000} className={input + " min-h-24"} value={f.notes} onChange={(e) => change("notes", e.target.value)} />
            </label>
          </div>
          <div aria-hidden="true" className="hidden">
            <input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => change("website", e.target.value)} />
          </div>
          <label className="mt-5 flex items-start gap-3 text-xs text-slate-400">
            <input required type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            Autorizo el uso de mis datos para que TRICONEX me contacte sobre esta solicitud.
          </label>
          <button disabled={busy} className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-4 font-bold disabled:opacity-50">
            {busy ? "Enviando…" : "Enviar solicitud"}
          </button>
          {message && <div className="mt-5 rounded-xl bg-[#080d18] p-4 text-sm">
            {message}
            {code && <p className="mt-2 font-semibold text-cyan-300">Código: {code}</p>}
            {contact && <div className="mt-4 border-t border-white/10 pt-4">
              <p className="text-slate-300">Contacto asignado: <strong className="text-white">{contact.name}</strong></p>
              <a href={contact.url} target="_blank" rel="noreferrer" className="mt-3 block rounded-xl bg-emerald-600 px-4 py-3 text-center font-bold text-white">
                Continuar por WhatsApp con {contact.name}
              </a>
              <p className="mt-2 text-xs text-slate-500">Se abrirá WhatsApp con los datos de tu solicitud preparados para enviar.</p>
            </div>}
          </div>}
        </form>
        <p className="mt-6 text-center text-xs text-slate-600">TRICONEX · Atención comercial Claro y VTR</p>
      </div>
    </main>
  );
}
