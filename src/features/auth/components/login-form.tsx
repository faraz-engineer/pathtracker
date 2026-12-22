"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { pageVariants } from "@/lib/motion";
import { signInSchema, signUpSchema } from "@/lib/validations/entities";
import {
  signInWithGoogleAction,
  signInWithPasswordAction,
  signUpWithPasswordAction,
} from "@/features/auth/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { toast } from "@/components/ui/toaster";

interface SignInValues {
  email: string;
  password: string;
}

interface SignUpValues {
  fullName: string;
  email: string;
  password: string;
}

interface LoginFormProps {
  nextPath: string;
  isSupabaseReady: boolean;
  callbackError?: boolean;
}

/**
 * Private authentication screen supporting Email + Password (sign in / sign up)
 * and Google OAuth, with Zod validation, rate-limit feedback, and generic errors.
 */
export function LoginForm({ nextPath, isSupabaseReady, callbackError = false }: LoginFormProps) {
  const [mode, setMode] = React.useState<"signin" | "signup">("signin");
  const [showSignInPassword, setShowSignInPassword] = React.useState(false);
  const [showSignUpPassword, setShowSignUpPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(
    callbackError ? "Could not complete authentication. Please try again." : null
  );
  const [serverNotice, setServerNotice] = React.useState<string | null>(null);
  const [isGooglePending, setIsGooglePending] = React.useState(false);

  const signInForm = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const signUpForm = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });

  const onSignInSubmit = async (values: SignInValues) => {
    setServerError(null);
    setServerNotice(null);

    const result = await signInWithPasswordAction({
      ...values,
      next: nextPath,
    });

    if (result && !result.ok) {
      setServerError(result.error ?? "Invalid email or password.");
    }
  };

  const onSignUpSubmit = async (values: SignUpValues) => {
    setServerError(null);
    setServerNotice(null);

    const result = await signUpWithPasswordAction(values);
    if (!result.ok) {
      setServerError(result.error ?? "Unable to process registration.");
      return;
    }

    setServerNotice(result.notice ?? "Account check complete.");
    signUpForm.reset();
    toast.success("Account request submitted");
  };

  const handleGoogleSignIn = async () => {
    setServerError(null);
    setServerNotice(null);
    setIsGooglePending(true);

    try {
      const result = await signInWithGoogleAction(nextPath);
      if (!result.ok || !result.redirectUrl) {
        setServerError(result.error ?? "Google sign-in is currently unavailable.");
        return;
      }

      window.location.assign(result.redirectUrl);
    } finally {
      setIsGooglePending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between px-4 py-6 sm:px-6">
      <div className="pt-hero-glow absolute inset-x-0 top-0 h-80" aria-hidden="true" />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="bg-accent-soft border-accent-border text-accent flex h-8 w-8 items-center justify-center rounded-md border">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-foreground text-sm font-semibold tracking-tight">
              PathTracker
            </span>
            <span className="type-mono-num text-muted text-[11px]">Private Vault</span>
          </div>
        </div>

        <ThemeToggle variant="icon" />
      </header>

      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="relative z-10 mx-auto my-8 w-full max-w-[420px]"
      >
        <Card variant="elevated" spotlight={false}>
          <CardHeader className="pb-4">
            <div className="mb-1 flex items-center justify-between">
              <Badge variant="accent" dot>
                RLS Protected
              </Badge>
              <span className="type-mono-num text-muted text-[11px]">BS CS · FFC 2028</span>
            </div>
            <CardTitle className="type-h1 pt-1">Sign in to PathTracker</CardTitle>
            <CardDescription>
              Access your private MTO readiness dashboard, FFC apprenticeship logbook, and graduate
              pipeline.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            {!isSupabaseReady && (
              <div
                role="status"
                className="bg-warning-soft border-warning-border text-warning-soft-fg flex items-start gap-2.5 rounded-md border p-3 text-xs"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">Supabase project keys not set yet</p>
                  <p className="mt-0.5 opacity-90">
                    Add your <code className="type-mono-num">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                    <code className="type-mono-num">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
                    <code className="type-mono-num">.env.local</code> to enable sign-in.
                  </p>
                </div>
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                className="bg-danger-soft border-danger-border text-danger-soft-fg flex items-start gap-2.5 rounded-md border p-3 text-xs"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            {serverNotice && (
              <div
                role="status"
                className="bg-accent-soft border-accent-border text-accent-soft-fg flex items-start gap-2.5 rounded-md border p-3 text-xs"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{serverNotice}</span>
              </div>
            )}

            <Button
              type="button"
              variant="secondary"
              size="lg"
              loading={isGooglePending}
              onClick={handleGoogleSignIn}
              className="w-full"
            >
              <GoogleGlyph />
              <span>Continue with Google</span>
            </Button>

            <div className="relative flex items-center py-1">
              <div className="border-hairline flex-1 border-t" />
              <span className="type-overline text-muted px-3">or email</span>
              <div className="border-hairline flex-1 border-t" />
            </div>

            <Tabs
              value={mode}
              onValueChange={(value) => {
                setMode(value as "signin" | "signup");
                setServerError(null);
                setServerNotice(null);
              }}
            >
              <TabsList variant="pill" className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Create Account</TabsTrigger>
              </TabsList>

              <TabsContent value="signin" className="mt-4">
                <form
                  onSubmit={signInForm.handleSubmit(onSignInSubmit)}
                  className="flex flex-col gap-3.5"
                  noValidate
                >
                  <FormField
                    id="signin-email"
                    label="Email"
                    required
                    error={signInForm.formState.errors.email?.message}
                  >
                    <Input
                      id="signin-email"
                      type="email"
                      autoComplete="email"
                      placeholder="faraz@example.com"
                      leadingIcon={<Mail className="h-3.5 w-3.5" />}
                      error={Boolean(signInForm.formState.errors.email)}
                      {...signInForm.register("email")}
                    />
                  </FormField>

                  <FormField
                    id="signin-password"
                    label="Password"
                    required
                    error={signInForm.formState.errors.password?.message}
                  >
                    <Input
                      id="signin-password"
                      type={showSignInPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      leadingIcon={<Lock className="h-3.5 w-3.5" />}
                      trailingElement={
                        <button
                          type="button"
                          onClick={() => setShowSignInPassword((prev) => !prev)}
                          aria-label={showSignInPassword ? "Hide password" : "Show password"}
                          className="text-muted hover:text-foreground cursor-pointer p-0.5"
                        >
                          {showSignInPassword ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      }
                      error={Boolean(signInForm.formState.errors.password)}
                      {...signInForm.register("password")}
                    />
                  </FormField>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={signInForm.formState.isSubmitting}
                    className="mt-1 w-full"
                  >
                    Sign In
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="mt-4">
                <form
                  onSubmit={signUpForm.handleSubmit(onSignUpSubmit)}
                  className="flex flex-col gap-3.5"
                  noValidate
                >
                  <FormField
                    id="signup-fullname"
                    label="Full Name"
                    required
                    error={signUpForm.formState.errors.fullName?.message}
                  >
                    <Input
                      id="signup-fullname"
                      type="text"
                      autoComplete="name"
                      placeholder="Faraz Zafar"
                      leadingIcon={<User className="h-3.5 w-3.5" />}
                      error={Boolean(signUpForm.formState.errors.fullName)}
                      {...signUpForm.register("fullName")}
                    />
                  </FormField>

                  <FormField
                    id="signup-email"
                    label="Email"
                    required
                    error={signUpForm.formState.errors.email?.message}
                  >
                    <Input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      placeholder="faraz@example.com"
                      leadingIcon={<Mail className="h-3.5 w-3.5" />}
                      error={Boolean(signUpForm.formState.errors.email)}
                      {...signUpForm.register("email")}
                    />
                  </FormField>

                  <FormField
                    id="signup-password"
                    label="Password"
                    hint="Min 10 characters with uppercase, lowercase, and a number."
                    required
                    error={signUpForm.formState.errors.password?.message}
                  >
                    <Input
                      id="signup-password"
                      type={showSignUpPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      leadingIcon={<Lock className="h-3.5 w-3.5" />}
                      trailingElement={
                        <button
                          type="button"
                          onClick={() => setShowSignUpPassword((prev) => !prev)}
                          aria-label={showSignUpPassword ? "Hide password" : "Show password"}
                          className="text-muted hover:text-foreground cursor-pointer p-0.5"
                        >
                          {showSignUpPassword ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      }
                      error={Boolean(signUpForm.formState.errors.password)}
                      {...signUpForm.register("password")}
                    />
                  </FormField>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={signUpForm.formState.isSubmitting}
                    className="mt-1 w-full"
                  >
                    Create Private Account
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </motion.div>

      <footer className="text-muted relative z-10 mx-auto flex w-full max-w-5xl items-center justify-center gap-2 text-xs">
        <ShieldCheck className="text-accent h-3.5 w-3.5" aria-hidden="true" />
        <span>Protected by Supabase Auth, Row Level Security, and server-side Zod validation.</span>
      </footer>
    </div>
  );
}

function GoogleGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.8 12.23c0-.71-.06-1.4-.18-2.06H12v3.9h5.49a4.69 4.69 0 0 1-2.03 3.08v2.56h3.29c1.92-1.77 3.05-4.38 3.05-7.48Z"
      />
      <path
        fill="currentColor"
        d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.29-2.56c-.91.61-2.08.97-3.46.97-2.66 0-4.91-1.8-5.71-4.22H2.89v2.64A10 10 0 0 0 12 22Z"
      />
      <path
        fill="currentColor"
        d="M6.29 13.73a6.01 6.01 0 0 1 0-3.46V7.63H2.89a10 10 0 0 0 0 8.74l3.4-2.64Z"
      />
      <path
        fill="currentColor"
        d="M12 6.05c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.01 14.74 2 12 2A10 10 0 0 0 2.89 7.63l3.4 2.64c.8-2.42 3.05-4.22 5.71-4.22Z"
      />
    </svg>
  );
}
