import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/captar" || path === "/reset-password") return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "Falta configurar Supabase." }, { status: 503 });

  let response = NextResponse.next({ request });
  const db = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await db.auth.getUser();
  let isAdmin = false;
  if (user) {
    const { data } = await db.from("crm_settings").select("id").eq("id", 1).maybeSingle();
    isAdmin = data?.id === 1;
  }
  if (path === "/login" && !isAdmin) return response;
  if (path !== "/login" && isAdmin) return response;
  if (path === "/login" && isAdmin) {
    const redirect = NextResponse.redirect(new URL("/", request.url));
    response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
    return redirect;
  }
  const redirect = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
  return redirect;
}
