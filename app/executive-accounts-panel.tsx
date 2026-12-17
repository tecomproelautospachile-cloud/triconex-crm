"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type Executive = { id: string; name: string; is_active: boolean };
type ExecutiveStat = { executive_id: string; name: string; is_active: boolean; weekly_leads: number };
type LeadRow = {
  id: string;
  lead_code: string;
  name: string;
  phone: string;
  comuna: string | null;
  direccion: string | null;
  service_type: string;
  brand: string;
  source: string;
  status: string;
  notes: string | null;
  assigned_at: string | null;
};
type DashboardStats = { executives: ExecutiveStat[] };

const formatDate = (value: string | null) => value ? new Intl.DateTimeFormat("es-CL", { dateStyle: "short", timeStyle: "short", timeZone: "America/Santiago" }).format(new Date(value)) : "—";
const csvCell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export default function ExecutiveAccountsPanel({ executives }: { executives: Executive[] }) {
  const db = useMemo(() => createClient(), []);
  const [selectedId, setSelectedId] = useState("");
  const [stats, setStats] = useState<ExecutiveStat[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const card = "rounded-2xl border border-white/10 bg-[#111d30] p-5";

  useEffect(() => {
    if (!selectedId && executives.length) setSelectedId(executives.find((executive) => executive.is_active)?.id ?? executives[0].id);
  }, [executives, selectedId]);

  const loadAccounts = useCallback(async () => {
    if (!selectedId) return;
    setLoading(true);
    setError("");
    const [statsResult, leadsResult] = await Promise.all([
      db.rpc("triconex_dashboard_stats"),
      db.rpc("triconex_executive_weekly_leads", { p_executive_id: selectedId }),
    ]);
    if (statsResult.error || leadsResult.error) {
      setError(statsResult.error?.message ?? leadsResult.error?.message ?? "No se pudo cargar la cuenta del ejecutivo.");
    } else {
      setStats(((statsResult.data as DashboardStats | null)?.executives ?? []) as ExecutiveStat[]);
      setLeads((leadsResult.data ?? []) as LeadRow[]);
    }
    setLoading(false);
  }, [db, selectedId]);

  useEffect(() => { void loadAccounts(); }, [loadAccounts]);

  async function exportCsv() {
    setExporting(true);
    setError("");
    try {
      const executive = executives.find((item) => item.id === selectedId);
      if (!executive) throw new Error("Selecciona un ejecutivo.");
      const rows = leads.map((lead) => [
        lead.assigned_at,
        lead.lead_code,
        lead.name,
        lead.phone,
        lead.comuna,
        lead.direccion,
        lead.service_type,
        lead.brand,
        lead.source,
        lead.status,
        lead.notes,
        executive.name,
      ]);
      const columns = ["fecha_asignacion", "codigo_lead", "nombre", "telefono", "comuna", "direccion", "servicio", "marca", "origen", "estado", "comentario", "ejecutivo"];
      const csv = `\uFEFF${[columns, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `triconex-${executive.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${new Date().toISOString().slice(0, 10)}.csv`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "No se pudo descargar la cuenta.");
    } finally {
      setExporting(false);
    }
  }

  const selectedExecutive = executives.find((executive) => executive.id === selectedId);
  const weeklyCount = stats.find((item) => item.executive_id === selectedId)?.weekly_leads ?? leads.length;

  return <div className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {executives.map((executive) => {
        const total = stats.find((item) => item.executive_id === executive.id)?.weekly_leads ?? 0;
        return <button type="button" key={executive.id} onClick={() => setSelectedId(executive.id)} className={`${card} text-left transition hover:border-blue-400/50 ${selectedId === executive.id ? "border-blue-400/60" : ""}`}>
          <span className="text-xs text-slate-400">{executive.is_active ? "Activo" : "Pausado"}</span>
          <h2 className="mt-2 font-bold">{executive.name}</h2>
          <p className="mt-3 text-3xl font-bold text-cyan-300">{total}</p>
          <p className="text-xs text-slate-400">leads esta semana</p>
        </button>;
      })}
    </div>

    <section className={card}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-400">Cuenta semanal</p>
          <h2 className="mt-1 text-xl font-bold">{selectedExecutive?.name ?? "Ejecutivo"}</h2>
          <p className="mt-1 text-sm text-slate-400">{weeklyCount} leads asignados esta semana</p>
        </div>
        <div className="flex gap-2">
          <select className="rounded-xl border border-white/10 bg-[#080d18] px-3 py-2 text-sm" value={selectedId} onChange={(event) => setSelectedId(event.target.value)} aria-label="Seleccionar ejecutivo">
            {executives.map((executive) => <option key={executive.id} value={executive.id}>{executive.name}{executive.is_active ? " · Activo" : " · Pausado"}</option>)}
          </select>
          <button type="button" disabled={exporting || loading || leads.length === 0} onClick={() => void exportCsv()} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold disabled:opacity-50">
            {exporting ? "Preparando…" : "Descargar CSV"}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mb-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {loading ? <p className="py-8 text-center text-sm text-slate-400">Cargando leads de la semana…</p> : leads.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Este ejecutivo todavía no tiene leads asignados esta semana.</p> : <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="text-xs text-slate-500"><tr>{["Asignado","Lead","Teléfono","Comuna","Servicio / marca","Estado"].map((label) => <th className="p-3" key={label}>{label}</th>)}</tr></thead>
          <tbody>{leads.map((lead) => <tr key={lead.id} className="border-t border-white/5">
            <td className="p-3 text-xs text-slate-400">{formatDate(lead.assigned_at)}</td>
            <td className="p-3">{lead.name}<p className="text-xs text-slate-500">{lead.lead_code}</p></td>
            <td className="p-3"><a className="text-blue-300" href={`https://wa.me/${lead.phone.replace(/\D/g, "")}`}>{lead.phone}</a></td>
            <td className="p-3">{lead.comuna ?? "—"}</td>
            <td className="p-3">{lead.service_type} · {lead.brand}</td>
            <td className="p-3">{lead.status}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>
  </div>;
}

