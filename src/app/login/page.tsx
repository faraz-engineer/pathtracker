import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/security/redirect";
import { LoginForm } from "@/features/auth/components/login-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your private PathTracker career command center.",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/");
  }

  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, "/");
  const callbackError = Boolean(params.error);

  return (
    <LoginForm
      nextPath={nextPath}
      isSupabaseReady={isSupabaseConfigured()}
      callbackError={callbackError}
    />
  );
}
