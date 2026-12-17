"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type ExecutiveOption = { id: string; name: string; is_active: boolean };
type HistoryRow = {
  id: string;
  lead_id: string;
  assignment_type: "admin" | "executive" | "pending";
  executive_id: string | null;
  assigned_to_admin: boolean;
  assigned_at: string;
  assigned_by: string;
  lead: {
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
  } | null;
  executive: { name: string } | null;
};

const selectFields = "id,lead_id,assignment_type,executive_id,assigned_to_admin,assigned_at,assigned_by,lead:leads!assignment_history_lead_id_fkey(lead_code,name,phone,comuna,direccion,service_type,brand,source,status,notes),executive:executives!assignment_history_executive_id_fkey(name)";
const timestamp = (value: string) => new Intl.DateTimeFormat("es-CL", { dateStyle: "short", timeStyle: "short", timeZone: "America/Santiago" }).format(new Date(value));
const csvCell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export default function HistoryPanel({ executives }: { executives: ExecutiveOption[] }) {
  const db = useMemo(() => createClient(), []);
  const [person, setPerson] = useState("all");
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<HistoryRow[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const pageSize = 50;
  const card = "rounded-2xl border border-white/10 bg-[#111d30] p-5";

  const queryForPerson = useCallback(() => {
    let query = db.from("assignment_history").select(selectFields, { count: "exact" }).order("assigned_at", { ascending: false });
    if (person === "admin") query = query.eq("assignment_type", "admin");
    else if (person === "pending") query = query.eq("assignment_type", "pending");
    else if (person !== "all") query = query.eq("executive_id", person);
    return query;
  }, [db, person]);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, count: total, error: queryError } = await queryForPerson().range(page * pageSize, page * pageSize + pageSize - 1);
    if (queryError) setError(queryError.message);
    else {
      setRows((data ?? []) as unknown as HistoryRow[]);
      setCount(total ?? 0);
    }
    setLoading(false);
  }, [page, queryForPerson]);

  useEffect(() => { void loadPage(); }, [loadPage]);

  async function exportCsv() {
    setExporting(true);
    setError("");
    try {
      const all: HistoryRow[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error: queryError } = await queryForPerson().range(offset, offset + 999);
        if (queryError) throw queryError;
        const batch = (data ?? []) as unknown as HistoryRow[];
        all.push(...batch);
        if (batch.length < 1000) break;
      }

      const columns = ["fecha_asignacion", "codigo_lead", "nombre", "telefono", "comuna", "direccion", "servicio", "marca", "origen", "estado_actual", "comentario", "asignado_a", "tipo_asignacion", "registrado_por"];
      const values = all.map((row) => [
        row.assigned_at,
        row.lead?.lead_code,
        row.lead?.name,
        row.lead?.phone,
        row.lead?.comuna,
        row.lead?.direccion,
        row.lead?.service_type,
        row.lead?.brand,
        row.lead?.source,
        row.lead?.status,
        row.lead?.notes,
        row.assignment_type === "admin" ? "Pedro Palma · Administrador" : row.executive?.name ?? "Sin asignar",
        row.assignment_type,
        row.assigned_by,
      ]);
      const csv = `\uFEFF${[columns, ...values].map((line) => line.map(csvCell).join(",")).join("\r\n")}`;
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const personName = person === "admin" ? "pedro-palma" : executives.find((executive) => executive.id === person)?.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") ?? person;
      anchor.href = url;
      anchor.download = `triconex-leads-${person === "all" ? "todos" : person === "pending" ? "sin-asignar" : personName}-${new Date().toISOString().slice(0, 10)}.csv`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "No se pudo descargar el historial.");
    } finally {
      setExporting(false);
    }
  }

  return <div className={card}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="font-bold">Historial de asignaciones</h2>
        <p className="mt-1 text-xs text-slate-400">Cada registro conserva el lead y la persona a quien se asignó.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <select className="rounded-xl border border-white/10 bg-[#080d18] px-3 py-2 text-sm" value={person} onChange={(event) => { setPerson(event.target.value); setPage(0); }} aria-label="Filtrar historial por persona">
          <option value="all">Todas las personas</option>
          <option value="admin">Pedro Palma · Administrador</option>
          {executives.map((executive) => <option key={executive.id} value={executive.id}>{executive.name}{executive.is_active ? " · Activo" : " · Pausado"}</option>)}
          <option value="pending">Sin asignar</option>
        </select>
        <button type="button" disabled={exporting || loading} onClick={() => void exportCsv()} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold disabled:opacity-50">
          {exporting ? "Preparando…" : "Descargar CSV"}
        </button>
      </div>
    </div>
    {error && <p role="alert" className="mb-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
    {loading ? <p className="py-8 text-center text-sm text-slate-400">Cargando historial…</p> : rows.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Todavía no hay asignaciones registradas para este filtro.</p> : <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="text-xs text-slate-500"><tr>{["Fecha","Lead","Teléfono","Origen","Asignado a","Estado"].map((label) => <th className="p-3" key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id} className="border-t border-white/5">
          <td className="p-3 text-xs text-slate-400">{timestamp(row.assigned_at)}</td>
          <td className="p-3">{row.lead?.name ?? "Lead eliminado"}<p className="text-xs text-slate-500">{row.lead?.lead_code ?? row.lead_id}</p></td>
          <td className="p-3">{row.lead?.phone ? <a className="text-blue-300" href={`https://wa.me/${row.lead.phone.replace(/\D/g, "")}`}>{row.lead.phone}</a> : "—"}</td>
          <td className="p-3">{row.lead?.source ?? "—"}</td>
          <td className="p-3">{row.assignment_type === "admin" ? "Pedro Palma · Administrador" : row.executive?.name ?? "Sin asignar"}</td>
          <td className="p-3">{row.lead?.status ?? "—"}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
      <span className="text-xs text-slate-500">{count.toLocaleString("es-CL")} asignaciones · página {page + 1}</span>
      <div className="flex gap-2">
        <button disabled={page === 0 || loading} onClick={() => setPage((value) => Math.max(0, value - 1))} className="rounded-lg border border-white/10 px-4 py-2 text-sm disabled:opacity-40">Anterior</button>
        <button disabled={(page + 1) * pageSize >= count || loading} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-white/10 px-4 py-2 text-sm disabled:opacity-40">Siguiente</button>
      </div>
    </div>
  </div>;
}

