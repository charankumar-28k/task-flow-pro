import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import Dashboard from "@/components/dashboard/Dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TaskFlow — Organize your day with style" },
      {
        name: "description",
        content:
          "TaskFlow is a glassmorphic task dashboard for tracking tasks, schedules, and productivity.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="glass rounded-3xl p-8">Loading…</div>
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" />;
  return <Dashboard />;
}
