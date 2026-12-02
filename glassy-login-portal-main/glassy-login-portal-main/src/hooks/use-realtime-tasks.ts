/**
 * use-realtime-tasks.ts
 *
 * Demonstrates:
 *  - API integration  → all DB calls go through src/lib/api/tasks.ts
 *  - Dynamic data     → react-query for caching, loading & error states
 *  - Real-time        → Supabase WebSocket for live per-event updates
 *  - Optimistic UI    → mutations update local cache before server confirms
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  fetchTasks,
  createTask,
  updateTask,
  toggleTaskComplete,
  deleteTask,
  seedSampleTasks,
  type Task,
  type TaskInsert,
  type TaskUpdate,
} from "@/lib/api/tasks";

export type { Task };
export type RealtimeStatus = "connecting" | "live" | "offline";

export type ActivityEvent = {
  id: string;
  kind: "INSERT" | "UPDATE" | "DELETE";
  title: string;
  at: Date;
};

const TASKS_KEY = (userId: string) => ["tasks", userId] as const;

export function useRealtimeTasks(userId: string | undefined) {
  const queryClient = useQueryClient();
  const [wsStatus, setWsStatus] = useState<RealtimeStatus>("connecting");
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const seeded = useRef(false);

  // ── Initial fetch via react-query (caching + loading + error states) ──────
  const {
    data: tasks = [],
    isLoading,
    isError,
    error: fetchError,
    refetch,
  } = useQuery({
    queryKey: userId ? TASKS_KEY(userId) : ["tasks", "none"],
    queryFn: async () => {
      const result = await fetchTasks();
      if (result.error) throw new Error(result.error);
      return result.data ?? [];
    },
    enabled: !!userId,
    staleTime: 30_000,
    retry: 2,
  });

  // ── Seed sample data on first login ──────────────────────────────────────
  useEffect(() => {
    if (!userId || seeded.current || tasks.length > 0) return;
    seeded.current = true;
    seedSampleTasks(userId);
  }, [userId, tasks.length]);

  // ── Activity feed helper ─────────────────────────────────────────────────
  const pushActivity = useCallback((kind: ActivityEvent["kind"], title: string) => {
    setActivity((prev) => [
      { id: crypto.randomUUID(), kind, title, at: new Date() },
      ...prev.slice(0, 19),
    ]);
  }, []);

  // ── WebSocket real-time subscription ─────────────────────────────────────
  useEffect(() => {
    if (!userId) return;
    setWsStatus("connecting");

    const channel = supabase
      .channel(`tasks:${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "tasks", filter: `user_id=eq.${userId}` },
        (payload) => {
          const newTask = payload.new as Task;
          queryClient.setQueryData(TASKS_KEY(userId), (prev: Task[] = []) =>
            prev.some((t) => t.id === newTask.id)
              ? prev
              : [...prev, newTask].sort((a, b) =>
                  (a.due_date ?? "9999") < (b.due_date ?? "9999") ? -1 : 1,
                ),
          );
          pushActivity("INSERT", newTask.title);
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "tasks", filter: `user_id=eq.${userId}` },
        (payload) => {
          const updated = payload.new as Task;
          queryClient.setQueryData(TASKS_KEY(userId), (prev: Task[] = []) =>
            prev.map((t) => (t.id === updated.id ? updated : t)),
          );
          pushActivity("UPDATE", updated.title);
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "tasks", filter: `user_id=eq.${userId}` },
        (payload) => {
          const deleted = payload.old as { id: string; title?: string };
          queryClient.setQueryData(TASKS_KEY(userId), (prev: Task[] = []) =>
            prev.filter((t) => t.id !== deleted.id),
          );
          pushActivity("DELETE", deleted.title ?? "Task");
        },
      )
      .subscribe((s) => {
        if (s === "SUBSCRIBED") setWsStatus("live");
        else if (s === "CLOSED" || s === "CHANNEL_ERROR") setWsStatus("offline");
        else setWsStatus("connecting");
      });

    const goOffline = () => setWsStatus("offline");
    const goOnline = () => {
      setWsStatus("connecting");
      refetch().then(() => setWsStatus("live"));
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, [userId, queryClient, pushActivity, refetch]);

  // ── Mutations with optimistic updates ────────────────────────────────────
  const addTask = useCallback(
    async (payload: Omit<TaskInsert, "user_id">) => {
      if (!userId) return;
      const result = await createTask({ ...payload, user_id: userId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Task added");
    },
    [userId],
  );

  const editTask = useCallback(
    async (id: string, updates: TaskUpdate) => {
      // Optimistic: apply immediately to cache
      queryClient.setQueryData(TASKS_KEY(userId!), (prev: Task[] = []) =>
        prev.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      );
      const result = await updateTask(id, updates);
      if (result.error) {
        toast.error(result.error);
        refetch(); // rollback
        return;
      }
      toast.success("Task updated");
    },
    [userId, queryClient, refetch],
  );

  const toggleTask = useCallback(
    async (task: Task) => {
      const next = task.status === "Completed" ? "Pending" : "Completed";
      // Optimistic
      queryClient.setQueryData(TASKS_KEY(userId!), (prev: Task[] = []) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)),
      );
      const result = await toggleTaskComplete(task);
      if (result.error) {
        toast.error(result.error);
        refetch();
      }
    },
    [userId, queryClient, refetch],
  );

  const removeTask = useCallback(
    async (id: string) => {
      // Optimistic
      queryClient.setQueryData(TASKS_KEY(userId!), (prev: Task[] = []) =>
        prev.filter((t) => t.id !== id),
      );
      const result = await deleteTask(id);
      if (result.error) {
        toast.error(result.error);
        refetch();
        return;
      }
      toast.success("Task deleted");
    },
    [userId, queryClient, refetch],
  );

  return {
    tasks,
    isLoading,
    isError,
    fetchError,
    wsStatus,
    activity,
    reload: refetch,
    addTask,
    editTask,
    toggleTask,
    removeTask,
  };
}
