interface SkeletonGridProps {
  count?: number;
}

export default function SkeletonGrid({ count = 10 }: SkeletonGridProps) {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
      aria-label="Loading results"
      role="status"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden"
        >
          <div className="w-full aspect-[3/4] skeleton" />
          <div className="p-3 space-y-2">
            <div className="h-4 rounded skeleton w-4/5" />
            <div className="h-3 rounded skeleton w-1/2" />
            <div className="flex gap-1 pt-1">
              <div className="h-4 w-12 rounded skeleton" />
              <div className="h-4 w-14 rounded skeleton" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
