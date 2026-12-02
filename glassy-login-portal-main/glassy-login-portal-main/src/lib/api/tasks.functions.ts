/**
 * tasks.functions.ts — Server-side task API using TanStack Start createServerFn
 *
 * These run on the server (Node.js) and are called from client components.
 * Demonstrates: full-stack application structure, server/client API integration.
 *
 * Usage in a component:
 *   const result = await getTaskStats({ data: { userId: user.id } });
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_ANON_KEY ??
    import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase env vars missing");
  return createClient<Database>(url, key);
}

/** Server fn: return aggregated task statistics for a user */
export const getTaskStats = createServerFn({ method: "POST" })
  .inputValidator(z.object({ userId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const sb = getSupabaseAdmin();
    const { data: tasks, error } = await sb
      .from("tasks")
      .select("status, priority, category")
      .eq("user_id", data.userId);

    if (error) throw new Error(error.message);

    const total      = tasks?.length ?? 0;
    const completed  = tasks?.filter((t) => t.status === "Completed").length ?? 0;
    const inProgress = tasks?.filter((t) => t.status === "In Progress").length ?? 0;
    const pending    = tasks?.filter((t) => t.status === "Pending").length ?? 0;
    const overdue    = tasks?.filter((t) => t.status === "Overdue").length ?? 0;

    const byCategory = (tasks ?? []).reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] ?? 0) + 1;
      return acc;
    }, {});

    const byPriority = (tasks ?? []).reduce<Record<string, number>>((acc, t) => {
      acc[t.priority] = (acc[t.priority] ?? 0) + 1;
      return acc;
    }, {});

    return { total, completed, inProgress, pending, overdue, byCategory, byPriority };
  });

/** Server fn: mark all overdue tasks (due_date < today and not completed) */
export const markOverdueTasks = createServerFn({ method: "POST" })
  .inputValidator(z.object({ userId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const sb = getSupabaseAdmin();
    const today = new Date().toISOString().slice(0, 10);
    const { count, error } = await sb
      .from("tasks")
      .update({ status: "Overdue" })
      .eq("user_id", data.userId)
      .lt("due_date", today)
      .not("status", "eq", "Completed")
      .not("status", "eq", "Overdue")
      .select("id", { count: "exact", head: true });

    if (error) throw new Error(error.message);
    return { updated: count ?? 0 };
  });
