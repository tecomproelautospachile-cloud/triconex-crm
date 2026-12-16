import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const allowedServices = new Set(["fibra_hogar", "movil", "duo", "trio", "otro"]);
const allowedBrands = new Set(["claro", "vtr", "otra"]);
const allowedSources = new Set(["web", "whatsapp", "facebook", "instagram", "referido", "otro"]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (typeof body.website === "string" && body.website.trim()) {
      return NextResponse.json({ ok: true, lead_code: "" });
    }
    if (body.consent !== true) {
      return NextResponse.json({ error: "Debes autorizar el uso de tus datos para continuar." }, { status: 400 });
    }

    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const sourceInput = String(body.source ?? "otro").trim().toLowerCase();
    const source = allowedSources.has(sourceInput) ? sourceInput : "otro";
    const comuna = String(body.comuna ?? "").trim();
    const direccion = String(body.direccion ?? "").trim();
    const serviceType = String(body.service_type ?? "fibra_hogar");
    const brand = String(body.brand ?? "claro");
    const notes = String(body.notes ?? "").trim();

    if (name.length < 2 || name.length > 160) return NextResponse.json({ error: "Ingresa un nombre válido." }, { status: 400 });
    if (phone.length < 6 || phone.length > 40) return NextResponse.json({ error: "Ingresa un teléfono válido." }, { status: 400 });
    if (!allowedServices.has(serviceType)) return NextResponse.json({ error: "Selecciona un servicio válido." }, { status: 400 });
    if (!allowedBrands.has(brand)) return NextResponse.json({ error: "Selecciona una marca válida." }, { status: 400 });
    if (comuna.length > 120 || direccion.length > 240 || notes.length > 2000) {
      return NextResponse.json({ error: "Uno de los campos supera el largo permitido." }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) return NextResponse.json({ error: "Formulario no configurado." }, { status: 503 });

    const supabase = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await supabase.rpc("triconex_register_lead", {
      p_name: name, p_phone: phone, p_source: source, p_comuna: comuna,
      p_direccion: direccion, p_service_type: serviceType, p_brand: brand, p_notes: notes,
    });
    if (error) {
      console.error("TRICONEX lead registration error:", error.message);
      return NextResponse.json({ error: "No pudimos registrar la solicitud. Intenta nuevamente más tarde." }, { status: 500 });
    }
    const row = Array.isArray(data) ? data[0] : data;
    return NextResponse.json({ ok: true, lead_code: row?.lead_code ?? "" });
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
}
