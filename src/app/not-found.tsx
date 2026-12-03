import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-2xl px-4 py-20 sm:px-6">
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="The requested route does not exist or is only available in development mode."
        action={
          <Button asChild variant="primary">
            <Link href="/">Return to Overview</Link>
          </Button>
        }
        className="w-full"
      />
    </div>
  );
}
