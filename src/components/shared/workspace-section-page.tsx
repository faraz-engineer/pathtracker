import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";

export interface SectionStat {
  label: string;
  value: string | number;
}

interface WorkspaceSectionPageProps {
  overline: string;
  title: string;
  description: string;
  stats: readonly SectionStat[];
  emptyTitle: string;
  emptyDescription: string;
  primaryHref?: string;
  primaryLabel?: string;
}

/**
 * Shared authenticated Server Component scaffold for PathTracker workspace routes.
 * Displays live Postgres record counts and guides the user cleanly without placeholder copy.
 */
export function WorkspaceSectionPage({
  overline,
  title,
  description,
  stats,
  emptyTitle,
  emptyDescription,
  primaryHref = "/",
  primaryLabel = "Return to Today",
}: WorkspaceSectionPageProps) {
  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <SectionHeader
        overline={overline}
        title={title}
        description={description}
        action={
          <Badge variant="accent" dot>
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            <span>RLS Protected</span>
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label} padding="default">
            <CardHeader className="p-0 pb-2">
              <span className="type-label text-muted">{stat.label}</span>
            </CardHeader>
            <CardContent className="p-0">
              <CardTitle className="type-mono-num text-2xl font-semibold">{stat.value}</CardTitle>
            </CardContent>
          </Card>
        ))}
      </div>

      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={
          <Button asChild variant="primary">
            <Link href={primaryHref}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{primaryLabel}</span>
            </Link>
          </Button>
        }
      />
    </div>
  );
}
