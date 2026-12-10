/**
 * Skeleton for portal pages. Renders inside DashboardShell (the sidebar and top
 * bar stay put), mirroring the dashboard grid so nothing jumps when data lands.
 */
export function DashboardSkeleton({ label = "Loading your dashboard" }: { label?: string }) {
  const block = "skeleton-shimmer";
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <span className="sr-only">{label}…</span>
      <div className="flex flex-col gap-2" aria-hidden>
        <div className={`${block} h-3 w-24`} />
        <div className={`${block} h-9 w-64`} />
        <div className={`${block} h-4 w-80 max-w-full`} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
        <div className="fy-hero min-h-[156px] p-5">
          <div className="flex h-full flex-col justify-between">
            <div className="h-9 w-32 rounded-xl bg-white/15" />
            <div className="h-10 w-24 animate-pulse rounded-xl bg-white/20 motion-reduce:animate-none" />
          </div>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="fy-card flex min-h-[156px] flex-col justify-between p-5">
            <div className={`${block} h-9 w-32`} />
            <div className={`${block} h-10 w-20`} />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-12" aria-hidden>
        <div className="fy-card flex flex-col gap-4 p-6 lg:col-span-6">
          <div className={`${block} h-4 w-40`} />
          <div className="flex h-44 items-end gap-3">
            {[40, 70, 55, 85, 30, 60, 75].map((h, i) => (
              <div key={i} className={`${block} flex-1 rounded-xl`} style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className="fy-card flex flex-col items-center justify-center gap-4 p-6 lg:col-span-3">
          <div className={`${block} h-28 w-48 rounded-t-full`} />
        </div>
        <div className="fy-card flex flex-col gap-3 p-6 lg:col-span-3">
          <div className={`${block} h-4 w-20`} />
          <div className={`${block} h-6 w-full`} />
          <div className={`${block} mt-auto h-11 w-full rounded-full`} />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-12" aria-hidden>
        <div className="fy-card flex flex-col gap-3 p-6 lg:col-span-7">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className={`${block} size-10 rounded-full`} />
              <div className="flex flex-1 flex-col gap-1.5">
                <div className={`${block} h-3.5 w-1/3`} />
                <div className={`${block} h-3 w-2/3`} />
              </div>
            </div>
          ))}
        </div>
        <div className="fy-swirl min-h-48 lg:col-span-5" />
      </div>
    </div>
  );
}
