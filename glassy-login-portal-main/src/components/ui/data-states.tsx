import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/* ---------- Skeleton pulse block ---------- */
function Sk({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-2xl bg-white/30 ${className ?? ""}`} />
  );
}

/* ---------- Dashboard skeleton (stat cards + table) ---------- */
export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="glass-strong rounded-3xl p-4 md:p-5 space-y-2">
            <Sk className="h-3 w-20" />
            <Sk className="h-8 w-12" />
            <Sk className="h-2.5 w-16" />
          </div>
        ))}
      </div>

      {/* two-column cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-strong rounded-3xl p-6 space-y-4">
          <Sk className="h-5 w-36" />
          <Sk className="h-44 w-full" />
        </div>
        <div className="glass-strong rounded-3xl p-6 space-y-3">
          <Sk className="h-5 w-32" />
          {Array.from({ length: 3 }).map((_, i) => (
            <Sk key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>

      {/* task table */}
      <div className="glass-strong rounded-3xl p-6 space-y-3">
        <div className="flex items-center justify-between mb-2">
          <Sk className="h-5 w-24" />
          <Sk className="h-9 w-28" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <Sk key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}

/* ---------- Task list skeleton (mobile cards) ---------- */
export function TaskListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass rounded-2xl p-4 space-y-2 animate-pulse">
          <div className="flex items-center gap-3">
            <Sk className="h-5 w-5 rounded-md shrink-0" />
            <Sk className="h-4 flex-1" />
          </div>
          <div className="flex gap-2 pl-8">
            <Sk className="h-5 w-16 rounded-full" />
            <Sk className="h-5 w-14 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Generic error state ---------- */
export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="glass-strong rounded-3xl p-10 flex flex-col items-center justify-center text-center gap-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[oklch(0.85_0.16_15/0.4)]">
        <AlertTriangle className="h-7 w-7 text-[oklch(0.55_0.22_15)]" />
      </div>
      <div>
        <p className="font-semibold text-base">Failed to load tasks</p>
        <p className="mt-1 text-sm text-muted-foreground max-w-sm">
          {message ?? "Something went wrong while fetching your data. Check your connection and try again."}
        </p>
      </div>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" className="glass-soft border-none gap-2">
          <RefreshCw className="h-4 w-4" /> Retry
        </Button>
      )}
    </div>
  );
}

/* ---------- Empty state ---------- */
export function EmptyState({
  title = "No tasks yet",
  body = "Add your first task to get started.",
  action,
}: {
  title?: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass-strong rounded-3xl p-10 flex flex-col items-center justify-center text-center gap-3">
      <div className="text-5xl select-none">📋</div>
      <p className="font-semibold text-base">{title}</p>
      <p className="text-sm text-muted-foreground max-w-xs">{body}</p>
      {action}
    </div>
  );
}
