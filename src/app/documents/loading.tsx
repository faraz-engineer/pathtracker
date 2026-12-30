import { Skeleton, SkeletonTable } from "@/components/ui/skeleton";

export default function DocumentsLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <Skeleton className="h-9 w-56" />
      <SkeletonTable rows={5} />
    </div>
  );
}
