
"use client";

import { useState } from "react";

type Lead = {
  id: number;
  name: string;
  phone: string;
  source: string;
  executive: string;
  date: string;
};

const executives = [
  "Ejecutivo 02", "Ejecutivo 03", "Ejecutivo 04",
  "Ejecutivo 05", "Ejecutivo 06", "Ejecutivo 07",
  "Ejecutivo 08", "Ejecutivo 09", "Ejecutivo 10",
  "Ejecutivo 11",
];

const admin = "Administrador";

export default function Home() {
  const [section, setSection] = useState("Resumen");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState("Facebook");
  const [notice, setNotice] = useState("");
  const [nextExecutive, setNextExecutive] = useState(0);

  const adminCount = leads.filter(
    (lead) => lead.executive === admin
  ).length;

  const teamCount = leads.length - adminCount;

  function addLead() {
    if (!name.trim() || !phone.trim()) {
      setNotice("Completa el nombre y el teléfono.");
      return;
    }

    const assigned =
      leads.length === 0 || adminCount / (leads.length + 1) < 0.3
        ? admin
        : executives[nextExecutive];

    const newLead: Lead = {
      id: Date.now(),
      name: name.trim(),
      phone: phone.trim(),
      source,
      executive: assigned,
      date: new Date().toLocaleString("es-CL"),
    };

    setLeads((previous) => [...previous, newLead]);

    if (assigned !== admin) {
      setNextExecutive((current) => (current + 1) % executives.length);
    }

    setName("");
    setPhone("");
    setNotice(`Cliente asignado a ${assigned}`);
  }

  const whatsappMessage = encodeURIComponent(
    "Hola, soy cliente de TRICONEX. Quisiera recibir información sobre sus servicios."
  );

  const whatsappLink = `https://wa.me/56966964391?text=${whatsappMessage}`;

  const menu = [
    "Resumen", "Leads", "Distribución",
    "Ejecutivos", "WhatsApp", "Configuración",
  ];

  return (
    <main className="min-h-screen bg-[#080d18] text-white flex">
      <aside className="w-64 shrink-0 bg-[#0c1424] border-r border-white/10 p-5 hidden md:flex flex-col">
        <div className="mb-10">
          <div className="text-3xl font-black tracking-widest">
            <span className="text-blue-400">TRI</span>CONEX
          </div>
          <div className="text-[10px] tracking-[4px] text-slate-500 mt-2">
            SMART ROUTING CRM
          </div>
        </div>

        <p className="text-xs text-slate-500 uppercase mb-3">
          Panel principal
        </p>

        <nav className="space-y-2">
          {menu.map((item) => (
            <button
              key={item}
              onClick={() => setSection(item)}
              className={`w-full text-left px-4 py-3 rounded-xl text-sm ${
                section === item
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:bg-white/5"
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="mt-auto rounded-xl bg-blue-500/10 border border-blue-400/20 p-4">
          <p className="text-xs text-blue-300">Regla comercial</p>
          <p className="font-bold mt-2">30% / 70%</p>
          <p className="text-xs text-slate-400 mt-1">
            Administrador y equipo
          </p>
        </div>
      </aside>

      <section className="flex-1 min-w-0 p-5 md:p-9">
        <header className="flex justify-between items-center gap-4 mb-9">
          <div>
            <p className="text-xs text-slate-500">TRICONEX / CRM</p>
            <h1 className="text-3xl font-bold mt-2">{section}</h1>
            <p className="text-sm text-slate-400 mt-2">
              Centro de gestión comercial.
            </p>
          </div>
          <span className="text-xs text-amber-300 border border-amber-500/30 bg-amber-500/10 rounded-full px-3 py-2">
            MODO DEMO
          </span>
        </header>

        {section === "Resumen" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                ["LEADS REGISTRADOS", leads.length],
                ["ADMINISTRACIÓN", adminCount],
                ["EQUIPO COMERCIAL", teamCount],
                ["EJECUTIVOS", 10],
              ].map(([label, value]) => (
                <div key={label} className="bg-[#111d30] border border-white/10 rounded-2xl p-5">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="text-3xl font-bold mt-3">{value}</p>
                </div>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-5 mt-6">
              <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
                <h2 className="font-bold text-lg">Distribución comercial</h2>
                <div className="mt-6 text-sm flex justify-between">
                  <span>Administrador</span>
                  <span className="text-blue-300">Objetivo 30%</span>
                </div>
                <div className="h-3 bg-slate-800 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-blue-500" style={{
                    width: `${leads.length ? adminCount / leads.length * 100 : 0}%`,
                  }} />
                </div>
                <div className="mt-6 text-sm flex justify-between">
                  <span>Equipo comercial</span>
                  <span className="text-cyan-300">Objetivo 70%</span>
                </div>
                <div className="h-3 bg-slate-800 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-cyan-400" style={{
                    width: `${leads.length ? teamCount / leads.length * 100 : 0}%`,
                  }} />
                </div>
              </div>

              <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
                <h2 className="font-bold text-lg">Estado del proyecto</h2>
                <div className="space-y-4 mt-5 text-sm">
                  <p>Panel visual: <span className="text-green-400">Activo</span></p>
                  <p>Registro de prueba: <span className="text-green-400">Activo</span></p>
                  <p>WhatsApp API: <span className="text-amber-300">Pendiente</span></p>
                  <p>Base de datos: <span className="text-amber-300">Pendiente</span></p>
                </div>
              </div>
            </div>
          </>
        )}

        {section === "Leads" && (
          <div className="space-y-5">
            <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
              <h2 className="font-bold text-lg">Registrar nuevo cliente</h2>
              <div className="grid md:grid-cols-2 gap-3 mt-5">
                <input value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Nombre del cliente"
                  className="bg-[#080d18] border border-white/10 rounded-xl p-3" />
                <input value={phone} onChange={(e) => setPhone(e.target.value)}
                  placeholder="Teléfono del cliente"
                  className="bg-[#080d18] border border-white/10 rounded-xl p-3" />
                <select value={source} onChange={(e) => setSource(e.target.value)}
                  className="bg-[#080d18] border border-white/10 rounded-xl p-3">
                  <option>Facebook</option>
                  <option>Instagram</option>
                  <option>TikTok</option>
                  <option>Otro</option>
                </select>
                <button onClick={addLead}
                  className="bg-blue-600 hover:bg-blue-500 rounded-xl p-3 font-bold">
                  + Registrar y asignar
                </button>
              </div>
              {notice && <p className="text-sm text-blue-300 mt-4">{notice}</p>}
            </div>

            <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6 overflow-x-auto">
              <h2 className="font-bold mb-4">Clientes registrados</h2>
              <table className="w-full text-sm text-left">
                <thead className="text-slate-500">
                  <tr>
                    <th className="p-3">Cliente</th>
                    <th className="p-3">Origen</th>
                    <th className="p-3">Asignado</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => (
                    <tr key={lead.id} className="border-t border-white/10">
                      <td className="p-3">{lead.name}</td>
                      <td className="p-3">{lead.source}</td>
                      <td className="p-3 text-cyan-300">{lead.executive}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {leads.length === 0 && (
                <p className="text-slate-500 text-sm">Todavía no hay clientes.</p>
              )}
            </div>
          </div>
        )}

        {section === "Distribución" && (
          <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
            <h2 className="text-xl font-bold">Regla 30 / 70</h2>
            <p className="text-slate-400 mt-3 text-sm">
              Administrador 30%. El 70% restante corresponde a diez ejecutivos.
            </p>
            <div className="mt-6 space-y-4">
              <p className="text-blue-300">Administrador · 30%</p>
              {executives.map((executive) => (
                <div key={executive} className="border-b border-white/10 pb-3 flex justify-between">
                  <span>{executive}</span>
                  <span className="text-cyan-300">Meta 7%</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-amber-300 mt-5">
              Motor demostrativo, pendiente de persistencia.
            </p>
          </div>
        )}

        {section === "Ejecutivos" && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-[#111d30] border border-white/10 rounded-2xl p-5">
              <p className="text-xs text-blue-300">ADMINISTRADOR</p>
              <h3 className="font-bold mt-2">{admin}</h3>
              <p className="text-sm text-slate-400 mt-3">{adminCount} leads</p>
            </div>
            {executives.map((executive) => (
              <div key={executive} className="bg-[#111d30] border border-white/10 rounded-2xl p-5">
                <p className="text-xs text-cyan-300">EQUIPO COMERCIAL</p>
                <h3 className="font-bold mt-2">{executive}</h3>
                <p className="text-sm text-slate-400 mt-3">
                  {leads.filter((lead) => lead.executive === executive).length} leads
                </p>
              </div>
            ))}
          </div>
        )}

        {section === "WhatsApp" && (
          <div className="bg-[#111d30] border border-white/10 rounded-2xl p-7">
            <h2 className="text-xl font-bold">Prueba de WhatsApp</h2>
            <p className="text-slate-400 text-sm mt-3">
              Abre WhatsApp con un mensaje dirigido al número configurado.
            </p>
            <div className="mt-6 bg-[#080d18] rounded-xl p-5">
              <p className="text-slate-400 text-xs">NÚMERO DE PRUEBA</p>
              <p className="text-xl font-bold mt-2">+56 9 6696 4391</p>
              <a href={whatsappLink} target="_blank" rel="noopener noreferrer"
                className="inline-block mt-6 bg-green-600 hover:bg-green-500 rounded-xl px-6 py-3 font-bold">
                Abrir WhatsApp
              </a>
            </div>
            <p className="text-xs text-amber-300 mt-5">
              El CRM todavía no recibe automáticamente las conversaciones.
            </p>
          </div>
        )}

        {section === "Configuración" && (
          <div className="bg-[#111d30] border border-white/10 rounded-2xl p-6">
            <h2 className="text-xl font-bold">Configuración TRICONEX</h2>
            <div className="space-y-4 mt-6 text-sm">
              <p>Participantes: 1 administrador + 10 ejecutivos.</p>
              <p>Distribución objetivo: 30% / 70%.</p>
              <p>Canales previstos: Facebook, Instagram y TikTok.</p>
              <p>WhatsApp Business Platform: pendiente.</p>
              <p>Base de datos permanente: pendiente.</p>
            </div>
          </div>
        )}

        <footer className="text-xs text-slate-600 text-center mt-10">
          TRICONEX SMART ROUTING · PROTOTIPO LOCAL
        </footer>
      </section>
    </main>
  );
}
