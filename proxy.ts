import { createClient } from "@/utils/supabase/middleware";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_ROUTES = ["/login", "/activar-cuenta"];

const feedPorRol = (role: string | null) =>
  role === "staff" ? "/staff/feed" : "/familia/feed";

export async function proxy(request: NextRequest) {
  const { supabase, response } = createClient(request);
  const { data: { user } } = await supabase.auth.getUser();
  const isAuthenticated = !!user;
  const pathname = request.nextUrl.pathname;
  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  // Resolver el rol del usuario logueado desde la tabla pública `users`.
  let role: string | null = null;
  if (isAuthenticated && user) {
    const { data: profile } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();
    role = profile?.role ?? null;
  }

  if (!isAuthenticated && !isPublicRoute) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isAuthenticated && isPublicRoute) {
    // Redirección automática por rol tras el login (sin selector).
    return NextResponse.redirect(new URL(feedPorRol(role), request.url));
  }

  // Protección de rutas por rol:
  // - /staff/* solo accesible a rol staff.
  // - /familia/* solo accesible a rol parent o admin.
  if (isAuthenticated && role) {
    if (pathname.startsWith("/staff/") && role !== "staff") {
      return NextResponse.redirect(new URL("/familia/feed", request.url));
    }
    if (pathname.startsWith("/familia/") && role === "staff") {
      return NextResponse.redirect(new URL("/staff/feed", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
