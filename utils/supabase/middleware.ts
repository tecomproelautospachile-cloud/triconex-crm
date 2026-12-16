import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ADMIN_EMAIL = "palmersppc@gmail.com";

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/captar" || pathname.startsWith("/api/leads")) return NextResponse.next();
  const isLoginPage = pathname === "/login";
  const isRecoveryPage = pathname === "/reset-password";

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(items) {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    } }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;
  if (!isAdmin && !isLoginPage && !isRecoveryPage) {
    const url = request.nextUrl.clone(); url.pathname = "/login"; url.search = "";
    return NextResponse.redirect(url);
  }
  if (isAdmin && isLoginPage) {
    const url = request.nextUrl.clone(); url.pathname = "/";
    return NextResponse.redirect(url);
  }
  return response;
}
