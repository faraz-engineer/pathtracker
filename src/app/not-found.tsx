import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl px-4 py-20 sm:px-6">
      <EmptyState
        title="Route not found"
        description="The page you requested does not exist or is only available during local development."
        action={
          <Button asChild variant="primary">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to Command Center</span>
            </Link>
          </Button>
        }
        className="w-full"
      />
    </div>
  );
}
