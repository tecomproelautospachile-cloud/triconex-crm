
"use client";

import { useState } from "react";

type Lead = {
  id: number;
  name: string;
  source: string;
  executive: string;
  date: string;
};

const executives = [
  "Ejecutivo 01 · Administración",
  "Ejecutivo 02",
  "Ejecutivo 03",
  "Ejecutivo 04",
  "Ejecutivo 05",
  "Ejecutivo 06",
  "Ejecutivo 07",
  "Ejecutivo 08",
  "Ejecutivo 09",
  "Ejecutivo 10",
  "Ejecutivo 11",
];

const initialLeads: Lead[] = [
  { id: 1001, name: "Cliente demostración 1", source: "Facebook", executive: executives[0], date: "Hoy" },
  { id: 1002, name: "Cliente demostración 2", source: "Instagram", executive: executives[1], date: "Hoy" },
  { id: 1003, name: "Cliente demostración 3", source: "TikTok", executive: executives[2], date: "Hoy" },
];

export default function Home() {
  const [section, setSection] = useState("Resumen");
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [teamIndex, setTeamIndex] = useState(1);
  const [name, setName] = useState("");
  const [source, setSource] = useState("Facebook");
  const [notice, setNotice] = useState("");

  const ownerLeads = leads.filter(
    (lead) => lead.executive === executives[0]
  ).length;

  const teamLeads = leads.length - ownerLeads;

  const getNextExecutive = () => {
    const total = leads.length;
    const ownerShare = total === 0 ? 0 : ownerLeads / total;

    if (ownerShare < 0.3) {
      return executives[0];
    }

    const selected = executives[teamIndex];
    return selected;
  };

  const addLead = () => {
    if (!name.trim()) {
      setNotice("Escribe el nombre del cliente primero.");
      return;
    }

    const executive = getNextExecutive();

    const newLead: Lead = {
      id: Date.now(),
      name: name.trim(),
      source,
      executive,
      date: new Date().toLocaleString("es-CL"),
    };

    setLeads((previous) => [...previous, newLead]);

    if (executive !== executives[0]) {
      setTeamIndex((current) => current >= 10 ? 1 : current + 1);
    }

    setName("");
    setNotice(`Lead asignado a ${executive}`);
  };

  const distribution = leads.length
    ? Math.round((ownerLeads / leads.length) * 100)
    : 0;

  const teamDistribution = leads.length
    ? Math.round((teamLeads / leads.length) * 100)
    : 0;

  const menu = ["Resumen", "Leads", "Distribución", "Campañas", "Ejecutivos", "Configuración"];

  return (
    <main className="min-h-screen bg-[#080d18] text-white flex">
      <aside className="w-64 min-h-screen bg-[#0c1424] border-r border-white/10 p-5 hidden md:flex flex-col">
        <div className="mb-10">
          <div className="text-2xl font-black tracking-widest">
            <span className="text-blue-400">TRI</span>CONEX
          </div>
          <div className="text-[10px] tracking-[4px] text-slate-500 mt-1">
            SMART ROUTING
          </div>
        </div>

        <div className="text-xs text-slate-500 uppercase tracking-widest mb-3">
          Plataforma
        </div>

        <nav className="space-y-2">
          {menu.map((item) => (
            <button
              key={item}
              onClick={() => setSection(item)}
              className={`w-full text-left px-4 py-3 rounded-xl text-sm transition ${
                section === item
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {item === "Resumen" && "▦  "}
              {item === "Leads" && "◉  "}
              {item === "Distribución" && "⇄  "}
              {item === "Campañas" && "◈  "}
              {item === "Ejecutivos" && "♙  "}
              {item === "Configuración" && "⚙  "}
              {item}
            </button>
          ))}
        </nav>

        <div className="mt-auto bg-blue-500/10 border border-blue-400/20 rounded-xl p-4">
          <div className="text-xs text-blue-300">Sistema de asignación</div>
          <div className="text-sm font-bold mt-2">Regla 30 / 70</div>
          <div className="text-xs text-slate-400 mt-1">
            30% administración · 70% equipo
          </div>
        </div>
      </aside>

      <section className="flex-1 p-5 md:p-9 max-w-[1600px]">
        <header className="flex flex-wrap justify-between items-center gap-4 mb-9">
          <div>
            <div className="text-sm text-slate-500">TRICONEX / Panel central</div>
            <h1 className="text-3xl font-bold mt-1">{section}</h1>
            <p className="text-slate-400 text-sm mt-2">
              Control inteligente de clientes y distribución comercial.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-[#111d30] border border-white/10 rounded-xl px-4 py-3">
            <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
            <div>
              <div className="text-sm font-semibold">Administrador</div>
              <div className="text-xs text-slate-500">Acceso principal</div>
            </div>
          </div>
        </header>

        {section === "Resumen" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
              {[
                ["LEADS REGISTRADOS", leads.length.toString(), "Clientes de demostración"],
                ["ADMINISTRACIÓN", ownerLeads.toString(), "Objetivo: 30%"],
                ["EQUIPO COMERCIAL", teamLeads.toString(), "Objetivo: 70%"],
                ["EJECUTIVOS", "10", "Más administrador"],
              ].map((item) => (
                <div key={item[0]} className="bg-[#111d30] border border-white/10 rounded-2xl p-5">
                  <div className="text-xs text-slate-500 tracking-wider">{item[0]}</div>
                  <div className="text-3xl font-bold mt-3">{item[1]}</div>
                  <div className="text-xs text-slate-500 mt-2">{item[2]}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-7">
              <div className="xl:col-span-2 bg-[#111d30] border border-white/10 rounded-2xl p-6">
                <h2 className="font-bold text-lg">Distribución de leads</h2>
                <p className="text-sm text-slate-500 mt-1">Objetivo comercial acumulado</p>
                <div className="mt-7 flex justify-between text-sm mb-2">
                  <span>Administración</span>
                  <span className="text-blue-300">{distribution}% / 30%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${distribution}%` }} />
                </div>
                <div className="mt-6 flex justify-between text-sm mb-2">
                  <span>Equipo comercial</span>
                  <span className="text-cyan-300">{teamDistribution}% / 70%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full bg-cyan-500 rounded-full" style={{ width: `${teamDistribution}%` }} />
                </div>
                <p className="text-xs text-slate-500 mt-5">
                  Los porcentajes reales pueden variar mientras se acumulan leads.
                </p>
              </div>

              <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
                <h2 className="font-bold text-lg">Smart Router</h2>
                <div className="mt-5 flex items-center gap-3">
                  <div className="w-3 h-3 bg-emerald-400 rounded-full"></div>
                  <span className="text-sm">Motor de prueba activo</span>
                </div>
                <div className="border-t border-white/10 mt-5 pt-5">
                  <div className="text-xs text-slate-500">Asignación principal</div>
                  <div className="text-2xl font-bold mt-1">30 / 70</div>
                  <div className="text-xs text-slate-400 mt-2">1 administrador + 10 ejecutivos</div>
                </div>
              </div>
            </div>

            <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
              <h2 className="font-bold text-lg mb-4">Últimos leads</h2>
              <LeadTable leads={leads.slice(-5).reverse()} />
            </div>
          </>
        )}

        {section === "Leads" && (
          <div className="space-y-5">
            <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
              <h2 className="font-bold text-lg">Registrar lead de prueba</h2>
              <p className="text-sm text-slate-500 mt-1">
                Simula la llegada de un nuevo cliente desde una campaña.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-5">
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Nombre del cliente"
                  className="bg-[#080d18] border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-blue-500"
                />
                <select
                  value={source}
                  onChange={(event) => setSource(event.target.value)}
                  className="bg-[#080d18] border border-white/10 rounded-xl px-4 py-3 outline-none"
                >
                  <option>Facebook</option>
                  <option>Instagram</option>
                  <option>TikTok</option>
                  <option>Otro</option>
                </select>
                <button
                  onClick={addLead}
                  className="bg-blue-600 hover:bg-blue-500 rounded-xl px-5 py-3 font-semibold"
                >
                  + Registrar y asignar
                </button>
              </div>
              {notice && <p className="text-sm text-blue-300 mt-4">{notice}</p>}
            </div>
            <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
              <h2 className="font-bold text-lg mb-4">Base de leads</h2>
              <LeadTable leads={[...leads].reverse()} />
            </div>
          </div>
        )}

        {section === "Distribución" && (
          <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
            <h2 className="font-bold text-xl">Reglas de distribución</h2>
            <p className="text-slate-400 text-sm mt-2">
              Configuración inicial del reparto comercial.
            </p>
            <div className="grid md:grid-cols-2 gap-4 mt-6">
              <div className="bg-[#080d18] rounded-xl p-5">
                <div className="text-slate-400 text-sm">Administrador · Ejecutivo 01</div>
                <div className="text-4xl font-bold text-blue-400 mt-2">30%</div>
                <div className="text-sm text-slate-500 mt-2">{ownerLeads} leads registrados</div>
              </div>
              <div className="bg-[#080d18] rounded-xl p-5">
                <div className="text-slate-400 text-sm">Equipo · Ejecutivos 02 al 11</div>
                <div className="text-4xl font-bold text-cyan-400 mt-2">70%</div>
                <div className="text-sm text-slate-500 mt-2">{teamLeads} leads registrados</div>
              </div>
            </div>
            <h3 className="font-semibold mt-8 mb-3">Reparto del equipo</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {executives.slice(1).map((executive) => (
                <div key={executive} className="bg-[#080d18] rounded-xl p-4 text-sm">
                  <div>{executive}</div>
                  <div className="text-cyan-300 text-xs mt-2">Objetivo: 7% del total</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === "Campañas" && (
          <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
            <h2 className="font-bold text-xl">Campañas publicitarias</h2>
            <p className="text-slate-400 text-sm mt-2">
              Aquí construiremos los enlaces inteligentes para tus anuncios.
            </p>
            <div className="mt-6 bg-[#080d18] rounded-xl p-5">
              <div className="text-blue-300 font-semibold">CONTRATA AQUÍ</div>
              <div className="text-sm text-slate-400 mt-2">
                Cada campaña tendrá un enlace propio para identificar el origen del cliente.
              </div>
              <div className="text-xs text-amber-300 mt-4">
                Pendiente: generar enlaces reales y conectarlos al servidor de asignación.
              </div>
            </div>
          </div>
        )}

        {section === "Ejecutivos" && (
          <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
            <h2 className="font-bold text-xl">Equipo comercial</h2>
            <p className="text-slate-400 text-sm mt-2">
              Los números y conexiones de WhatsApp se configurarán en una siguiente etapa.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
              {executives.map((executive, index) => {
                const count = leads.filter((lead) => lead.executive === executive).length;
                return (
                  <div key={executive} className="bg-[#080d18] rounded-xl p-5">
                    <div className="text-xs text-slate-500">
                      {index === 0 ? "ADMINISTRADOR" : `EJECUTIVO ${String(index + 1).padStart(2, "0")}`}
                    </div>
                    <div className="font-semibold mt-2">{executive}</div>
                    <div className="text-sm text-cyan-300 mt-3">{count} leads asignados</div>
                    <div className="text-xs text-slate-500 mt-2">WhatsApp: pendiente de configurar</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {section === "Configuración" && (
          <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
            <h2 className="font-bold text-xl">Configuración del sistema</h2>
            <div className="space-y-4 mt-6 text-sm">
              <div className="flex justify-between border-b border-white/10 pb-4">
                <span className="text-slate-400">Nombre de plataforma</span>
                <span>TRICONEX Smart Routing</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-4">
                <span className="text-slate-400">Distribución</span>
                <span>30% / 70%</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-4">
                <span className="text-slate-400">Ejecutivos</span>
                <span>10 + administrador</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-4">
                <span className="text-slate-400">Base de datos real</span>
                <span className="text-amber-300">Pendiente</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">WhatsApp API</span>
                <span className="text-amber-300">Pendiente</span>
              </div>
            </div>
          </div>
        )}

        <footer className="text-xs text-slate-600 mt-10 text-center">
          TRICONEX SMART ROUTING · PROTOTIPO DE DESARROLLO
        </footer>
      </section>
    </main>
  );
}

function LeadTable({ leads }: { leads: Lead[] }) {
  if (leads.length === 0) {
    return <p className="text-sm text-slate-500">Todavía no hay leads registrados.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="text-slate-500 border-b border-white/10">
          <tr>
            <th className="py-3 pr-4">Cliente</th>
            <th className="py-3 pr-4">Origen</th>
            <th className="py-3 pr-4">Ejecutivo asignado</th>
            <th className="py-3">Fecha</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead.id} className="border-b border-white/5">
              <td className="py-4 pr-4 font-medium">{lead.name}</td>
              <td className="py-4 pr-4 text-slate-400">{lead.source}</td>
              <td className="py-4 pr-4 text-blue-300">{lead.executive}</td>
              <td className="py-4 text-slate-500">{lead.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

