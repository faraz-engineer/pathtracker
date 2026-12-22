"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  AUTH_OAUTH_LIMIT,
  AUTH_SIGNIN_LIMIT,
  AUTH_SIGNUP_LIMIT,
  extractClientIp,
  globalRateLimiter,
} from "@/lib/security/rate-limit";
import { sanitizeRedirectPath } from "@/lib/security/redirect";
import { signInSchema, signUpSchema, validateServerInput } from "@/lib/validations/entities";
import {
  GENERIC_AUTH_UNAVAILABLE_ERROR,
  GENERIC_RATE_LIMIT_ERROR,
  mapSignInError,
  mapSignUpNotice,
} from "@/features/auth/errors";

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  notice?: string;
  fieldErrors?: Record<string, string>;
  redirectUrl?: string;
}

async function resolveOriginFromHeaders(): Promise<string> {
  const headerStore = await headers();
  const origin = headerStore.get("origin");
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // Fallback to host header below.
    }
  }

  const forwardedHost = headerStore.get("x-forwarded-host");
  const host = forwardedHost ?? headerStore.get("host") ?? "localhost:3000";
  const proto =
    headerStore.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function signInWithPasswordAction(input: {
  email: string;
  password: string;
  next?: string;
}): Promise<AuthActionResult> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`auth:signin:${clientIp}`, AUTH_SIGNIN_LIMIT);

  if (!limit.allowed) {
    return {
      ok: false,
      error: GENERIC_RATE_LIMIT_ERROR,
    };
  }

  const validated = validateServerInput(signInSchema, input);
  if (!validated.ok) {
    return {
      ok: false,
      error: validated.error,
      fieldErrors: validated.fieldErrors,
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: GENERIC_AUTH_UNAVAILABLE_ERROR,
    };
  }

  const safeNext = sanitizeRedirectPath(input.next, "/");

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: validated.data.email,
      password: validated.data.password,
    });

    if (error) {
      return {
        ok: false,
        error: mapSignInError(),
      };
    }
  } catch {
    return {
      ok: false,
      error: GENERIC_AUTH_UNAVAILABLE_ERROR,
    };
  }

  redirect(safeNext);
}

export async function signUpWithPasswordAction(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`auth:signup:${clientIp}`, AUTH_SIGNUP_LIMIT);

  if (!limit.allowed) {
    return {
      ok: false,
      error: GENERIC_RATE_LIMIT_ERROR,
    };
  }

  const validated = validateServerInput(signUpSchema, input);
  if (!validated.ok) {
    return {
      ok: false,
      error: validated.error,
      fieldErrors: validated.fieldErrors,
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: GENERIC_AUTH_UNAVAILABLE_ERROR,
    };
  }

  try {
    const origin = await resolveOriginFromHeaders();
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signUp({
      email: validated.data.email,
      password: validated.data.password,
      options: {
        data: {
          full_name: validated.data.fullName,
        },
        emailRedirectTo: `${origin}/auth/callback?next=/`,
      },
    });
  } catch {
    return {
      ok: false,
      error: GENERIC_AUTH_UNAVAILABLE_ERROR,
    };
  }

  // Always return a neutral notice regardless of whether the email already exists.
  return {
    ok: true,
    notice: mapSignUpNotice(),
  };
}

export async function signInWithGoogleAction(nextPath?: string): Promise<AuthActionResult> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`auth:oauth:${clientIp}`, AUTH_OAUTH_LIMIT);

  if (!limit.allowed) {
    return {
      ok: false,
      error: GENERIC_RATE_LIMIT_ERROR,
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: GENERIC_AUTH_UNAVAILABLE_ERROR,
    };
  }

  const safeNext = sanitizeRedirectPath(nextPath, "/");

  try {
    const origin = await resolveOriginFromHeaders();
    const supabase = await createSupabaseServerClient();
    const callbackUrl = new URL("/auth/callback", origin);
    callbackUrl.searchParams.set("next", safeNext);

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl.toString(),
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
      },
    });

    if (error || !data.url) {
      return {
        ok: false,
        error: GENERIC_AUTH_UNAVAILABLE_ERROR,
      };
    }

    return {
      ok: true,
      redirectUrl: data.url,
    };
  } catch {
    return {
      ok: false,
      error: GENERIC_AUTH_UNAVAILABLE_ERROR,
    };
  }
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // Proceed to login redirect even if upstream signOut call fails.
    }
  }

  redirect("/login");
}
