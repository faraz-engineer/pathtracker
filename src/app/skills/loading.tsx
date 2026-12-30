import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";

export default function SkillsLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SkeletonCard className="h-44 lg:col-span-5" />
        <SkeletonCard className="h-44 lg:col-span-7" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}
