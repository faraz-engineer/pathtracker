import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/security/redirect";

/**
 * Handles OAuth PKCE code exchange and email verification callbacks.
 * Strictly validates the `next` redirect target to prevent open redirects.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const safeNext = sanitizeRedirectPath(searchParams.get("next"), "/");

  if (!code || !isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/login?error=auth_callback_failed", origin));
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(new URL("/login?error=auth_callback_failed", origin));
    }

    return NextResponse.redirect(new URL(safeNext, origin));
  } catch {
    return NextResponse.redirect(new URL("/login?error=auth_callback_failed", origin));
  }
}
