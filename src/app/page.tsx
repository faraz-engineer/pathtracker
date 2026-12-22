import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadDashboardSnapshot } from "@/features/dashboard/queries";
import { HomeTodayView } from "@/features/dashboard/components/home-today-view";
import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

async function DashboardDataLoader({ userId }: { userId: string }) {
  const now = new Date();
  const snapshot = await loadDashboardSnapshot(userId, now);
  return <HomeTodayView snapshot={snapshot} serverNowIso={now.toISOString()} />;
}

function TodayDashboardSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 border-b pb-6 lg:flex-row lg:items-end">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-10 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid w-full grid-cols-2 gap-3 lg:w-[480px]">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SkeletonCard className="h-72 lg:col-span-5" />
        <SkeletonCard className="h-72 lg:col-span-7" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SkeletonCard className="h-72 lg:col-span-5" />
        <SkeletonCard className="h-72 lg:col-span-7" />
      </div>
    </div>
  );
}

export default async function HomePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <Suspense fallback={<TodayDashboardSkeleton />}>
      <DashboardDataLoader userId={user.id} />
    </Suspense>
  );
}
