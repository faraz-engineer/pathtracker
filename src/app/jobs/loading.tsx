import { Skeleton, SkeletonCard, SkeletonTable } from "@/components/ui/skeleton";

export default function JobsLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <SkeletonCard className="h-24" />
      <SkeletonTable rows={5} />
    </div>
  );
}
