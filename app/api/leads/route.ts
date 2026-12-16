import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedServices = new Set(["fibra_hogar", "movil", "duo", "trio", "otro"]);
const allowedBrands = new Set(["claro", "vtr", "otra"]);
const allowedSources = new Set(["web", "whatsapp", "facebook", "instagram", "referido", "otro"]);
const MAX_BODY_BYTES = 12 * 1024;

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
}

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  try {
    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      return response({ error: "Formato de solicitud no válido." }, 415);
    }

    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > MAX_BODY_BYTES) return response({ error: "La solicitud supera el tamaño permitido." }, 413);

    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
      return response({ error: "La solicitud supera el tamaño permitido." }, 413);
    }

    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return response({ error: "Solicitud inválida." }, 400);
    }
    const input = body as Record<string, unknown>;

    // Honeypot: respond neutrally without creating a lead.
    if (clean(input.website, 200)) return response({ ok: true, lead_code: "" });
    if (input.consent !== true) {
      return response({ error: "Debes autorizar el uso de tus datos para continuar." }, 400);
    }

    const name = clean(input.name, 160);
    const phone = clean(input.phone, 40);
    const source = clean(input.source ?? "otro", 24).toLowerCase();
    const comuna = clean(input.comuna, 120);
    const direccion = clean(input.direccion, 240);
    const serviceType = clean(input.service_type ?? "fibra_hogar", 32);
    const brand = clean(input.brand ?? "claro", 16);
    const notes = clean(input.notes, 2000);

    if (name.length < 2) return response({ error: "Ingresa un nombre válido." }, 400);
    if (phone.length < 8 || !/^\+?[0-9\s().-]{8,40}$/.test(phone)) {
      return response({ error: "Ingresa un teléfono válido." }, 400);
    }
    if (!allowedServices.has(serviceType)) return response({ error: "Selecciona un servicio válido." }, 400);
    if (!allowedBrands.has(brand)) return response({ error: "Selecciona una marca válida." }, 400);
    if (!allowedSources.has(source)) return response({ error: "Selecciona un origen válido." }, 400);

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !publishableKey) return response({ error: "Formulario no configurado." }, 503);

    // Vercel supplies the connecting IP in these headers. Only a one-way digest is persisted.
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const clientIp = request.headers.get("x-real-ip")?.trim() || forwarded;
    if (!clientIp) return response({ error: "No pudimos validar la solicitud. Intenta nuevamente." }, 503);
    const fingerprint = createHash("sha256").update(`${clientIp}:${publishableKey}`).digest("hex");

    // The public key is safe in this route. Database permissions expose only the two
    // narrowly-scoped SECURITY DEFINER RPCs, not direct table access.
    const supabase = createClient(url, publishableKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: allowed, error: rateError } = await supabase.rpc("triconex_check_lead_rate_limit", {
      p_fingerprint: fingerprint,
    });
    if (rateError) {
      console.error("TRICONEX rate limit check failed:", rateError.code ?? "unknown");
      return response({ error: "No pudimos validar la solicitud. Intenta nuevamente más tarde." }, 503);
    }
    if (allowed !== true) {
      return response({ error: "Has enviado varias solicitudes. Espera 10 minutos antes de intentarlo nuevamente." }, 429);
    }

    const { data, error } = await supabase.rpc("triconex_register_lead", {
      p_name: name,
      p_phone: phone,
      p_source: source,
      p_comuna: comuna,
      p_direccion: direccion,
      p_service_type: serviceType,
      p_brand: brand,
      p_notes: notes,
    });
    if (error) {
      console.error("TRICONEX lead registration failed:", error.code ?? "unknown");
      return response({ error: "No pudimos registrar la solicitud. Intenta nuevamente más tarde." }, 500);
    }

    const row = Array.isArray(data) ? data[0] : data;
    return response({ ok: true, lead_code: row?.lead_code ?? "" });
  } catch {
    return response({ error: "Solicitud inválida." }, 400);
  }
}
