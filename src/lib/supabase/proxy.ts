import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig, isSupabaseConfigured } from "@/lib/supabase/config";

const PUBLIC_PATHS = ["/login", "/auth/callback", "/api/cron"];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return true;
  }

  if (process.env.NODE_ENV === "development" && pathname.startsWith("/design-system")) {
    return true;
  }

  return false;
}

/**
 * Refreshes the Supabase session cookie and protects all non-public routes.
 * Redirects unauthenticated page requests to /login and returns 401 for /api/* routes.
 */
export async function updateSessionAndProtectRoutes(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({
    request,
  });

  const { pathname } = request.nextUrl;
  const publicRoute = isPublicPath(pathname);

  if (!isSupabaseConfigured()) {
    if (pathname.startsWith("/api/") && !publicRoute) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!publicRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  const { url, anonKey } = getSupabasePublicConfig();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  let userId: string | null = null;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  } catch {
    userId = null;
  }

  if (!userId && !publicRoute) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (userId && pathname === "/login") {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  return response;
}
