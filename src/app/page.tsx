import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Compass, Layers, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export default function HomePage() {
  const isDev = process.env.NODE_ENV === "development";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
      <section className="flex flex-col gap-4 border-b pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="accent" dot>
            Phase 0 · Foundation & Design System
          </Badge>
          <Badge variant="neutral">BS CS + FFC Apprenticeship</Badge>
          <Badge variant="neutral">Target: Dec 2028</Badge>
        </div>

        <h1 className="type-display text-foreground max-w-3xl">PathTracker Workspace Foundation</h1>

        <p className="type-body text-secondary max-w-2xl">
          Architecture, strict TypeScript tooling, editorial design tokens, and interactive UI
          primitives are ready. Product modules for targets, roadmap, FFC logbook, and readiness
          analytics will build directly on this shell.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {isDev && (
            <Button asChild variant="primary">
              <Link href="/design-system">
                <Layers className="h-4 w-4" aria-hidden="true" />
                <span>Inspect Design System</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
          <ThemeToggle variant="segmented" />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <span className="type-overline text-muted">Primary Track</span>
              <Compass className="text-accent h-4 w-4" aria-hidden="true" />
            </div>
            <CardTitle className="pt-1">Pakistan Industrial IT MTO</CardTitle>
            <CardDescription>
              FFC, Fatima Fertilizer, HUBCO, PARCO, and peer energy/chemical enterprises.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={100} label="Foundation Setup" showValue tone="accent" size="sm" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <span className="type-overline text-muted">Secondary Track</span>
              <ShieldCheck className="text-success h-4 w-4" aria-hidden="true" />
            </div>
            <CardTitle className="pt-1">International Graduate IT</CardTitle>
            <CardDescription>
              Targeted graduate pipelines across UAE, Qatar, Saudi Arabia, Turkey, and China.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {["UAE", "Qatar", "Saudi", "Turkey", "China"].map((country) => (
                <Badge key={country} variant="neutral">
                  {country}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <span className="type-overline text-muted">Engineering Baseline</span>
              <CheckCircle2 className="text-success h-4 w-4" aria-hidden="true" />
            </div>
            <CardTitle className="pt-1">Strict Stack Verified</CardTitle>
            <CardDescription>
              Next.js App Router, strict TypeScript, Tailwind v4, Framer Motion, and Supabase SSR.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="type-mono-num text-muted text-xs">
              Tip: Press <span className="text-foreground font-medium">Cmd/Ctrl + K</span> to open
              the command palette.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
