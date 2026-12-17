import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
}

const allowedServices = new Set(["fibra_hogar", "movil", "duo", "trio", "otro"]);
const allowedBrands = new Set(["claro", "vtr", "otra"]);
const allowedSources = new Set(["web", "whatsapp", "facebook", "instagram", "referido", "otro"]);

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Método no permitido." }, 405);
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return json({ error: "Formato de solicitud no válido." }, 415);
  }

  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 12 * 1024) {
      return json({ error: "La solicitud supera el tamaño permitido." }, 413);
    }
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Solicitud inválida." }, 400);
    const input = body as Record<string, unknown>;

    if (clean(input.website, 200)) return json({ ok: true, lead_code: "" });
    if (input.consent !== true) return json({ error: "Debes autorizar el uso de tus datos para continuar." }, 400);

    const name = clean(input.name, 160);
    const phone = clean(input.phone, 40);
    const source = clean(input.source ?? "otro", 24).toLowerCase();
    const comuna = clean(input.comuna, 120);
    const direccion = clean(input.direccion, 240);
    const serviceType = clean(input.service_type ?? "fibra_hogar", 32);
    const brand = clean(input.brand ?? "claro", 16);
    const notes = clean(input.notes, 2000);

    if (name.length < 2) return json({ error: "Ingresa un nombre válido." }, 400);
    if (phone.length < 8 || !/^\+?[0-9\s().-]{8,40}$/.test(phone)) return json({ error: "Ingresa un teléfono válido." }, 400);
    if (!allowedServices.has(serviceType)) return json({ error: "Selecciona un servicio válido." }, 400);
    if (!allowedBrands.has(brand)) return json({ error: "Selecciona una marca válida." }, 400);
    if (!allowedSources.has(source)) return json({ error: "Selecciona un origen válido." }, 400);

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return json({ error: "Formulario no configurado." }, 503);

    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const clientIp = request.headers.get("cf-connecting-ip")?.trim() || forwarded;
    if (!clientIp) return json({ error: "No pudimos validar la solicitud. Intenta nuevamente." }, 503);
    const fingerprint = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(clientIp));
    const fingerprintHex = Array.from(new Uint8Array(fingerprint)).map((b) => b.toString(16).padStart(2, "0")).join("");

    const supabase = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: allowed, error: rateError } = await supabase.rpc("triconex_check_lead_rate_limit", {
      p_fingerprint: fingerprintHex,
    });
    if (rateError) {
      console.error("TRICONEX rate limit check failed:", rateError.code ?? "unknown");
      return json({ error: "No pudimos validar la solicitud. Intenta nuevamente más tarde." }, 503);
    }
    if (allowed !== true) return json({ error: "Has enviado varias solicitudes. Espera 10 minutos antes de intentarlo nuevamente." }, 429);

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
      return json({ error: "No pudimos registrar la solicitud. Intenta nuevamente más tarde." }, 500);
    }

    const row = Array.isArray(data) ? data[0] : data;
    let contactNumber = typeof row?.whatsapp_number === "string" ? row.whatsapp_number : "";
    let contactName = typeof row?.executive_name === "string" ? row.executive_name : "Equipo TRICONEX";
    if (row?.assignment_type === "admin") {
      const { data: settings, error: settingsError } = await supabase
        .from("crm_settings").select("admin_whatsapp").eq("id", 1).maybeSingle();
      if (!settingsError && typeof settings?.admin_whatsapp === "string") {
        contactNumber = settings.admin_whatsapp;
        contactName = "Administrador TRICONEX";
      }
    }

    return json({
      ok: true,
      lead_code: row?.lead_code ?? "",
      assignment_type: row?.assignment_type ?? "pending",
      contact_name: contactName,
      whatsapp_number: contactNumber,
    });
  } catch {
    return json({ error: "Solicitud inválida." }, 400);
  }
});
