export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-[--color-white]">
      {/* Nav skeleton */}
      <div className="border-b border-[--color-gray-500]/10 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="h-5 w-24 skeleton-shimmer rounded-lg" />
          <div className="flex gap-3">
            <div className="h-9 w-20 skeleton-shimmer rounded-xl" />
            <div className="h-9 w-20 skeleton-shimmer rounded-xl" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6">
        {/* Route title skeleton */}
        <div className="mb-6">
          <div className="h-3 w-12 skeleton-shimmer rounded" />
          <div className="mt-3 h-8 w-80 skeleton-shimmer rounded-lg" />
        </div>

        {/* Recommendation banner skeleton */}
        <div className="mb-6 skeleton-shimmer rounded-3xl p-5 sm:p-7">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 shrink-0 skeleton-shimmer rounded-2xl" />
            <div className="flex-1 space-y-2.5">
              <div className="h-3 w-28 skeleton-shimmer rounded" />
              <div className="h-5 w-64 skeleton-shimmer rounded" />
              <div className="h-3.5 w-full max-w-md skeleton-shimmer rounded" />
            </div>
          </div>
        </div>

        {/* Three cards row */}
        <div className="mb-6 grid gap-6 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton-shimmer rounded-3xl p-5 sm:p-8">
              <div className="mb-4 h-3 w-24 skeleton-shimmer rounded" />
              <div className="space-y-3">
                <div className="h-4 w-40 skeleton-shimmer rounded" />
                <div className="h-4 w-32 skeleton-shimmer rounded" />
                <div className="h-4 w-36 skeleton-shimmer rounded" />
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-4 w-20 skeleton-shimmer rounded" />
                  <div className="h-4 w-20 skeleton-shimmer rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Map + pricing row */}
        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          <div className="h-72 skeleton-shimmer rounded-3xl" />
          <div className="h-72 skeleton-shimmer rounded-3xl" />
        </div>

        {/* Timeline skeleton */}
        <div className="skeleton-shimmer rounded-3xl p-5 sm:p-8">
          <div className="mb-4 h-3 w-28 skeleton-shimmer rounded" />
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="h-3.5 w-3.5 skeleton-shimmer rounded-full" />
                  <div className="h-2.5 w-12 skeleton-shimmer rounded" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
