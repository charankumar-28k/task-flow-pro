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

  useEffect(() => {
    if (!userId || seeded.current || tasks.length > 0) return;
    seeded.current = true;
    seedSampleTasks(userId);
  }, [userId, tasks.length]);

  const pushActivity = useCallback((kind: ActivityEvent["kind"], title: string) => {
    setActivity((prev) => [
      { id: crypto.randomUUID(), kind, title, at: new Date() },
      ...prev.slice(0, 19),
    ]);
  }, []);

  // Supabase Realtime WebSocket subscription
  useEffect(() => {
    if (!userId) return;
    setWsStatus("connecting");

    const channel = supabase
      .channel(`tasks:${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "tasks", filter: `user_id=eq.${userId}` },
        (payload) => {
          const t = payload.new as Task;
          queryClient.setQueryData(TASKS_KEY(userId), (prev: Task[] = []) =>
            prev.some((x) => x.id === t.id)
              ? prev
              : [...prev, t].sort((a, b) =>
                  (a.due_date ?? "9999") < (b.due_date ?? "9999") ? -1 : 1,
                ),
          );
          pushActivity("INSERT", t.title);
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "tasks", filter: `user_id=eq.${userId}` },
        (payload) => {
          const t = payload.new as Task;
          queryClient.setQueryData(TASKS_KEY(userId), (prev: Task[] = []) =>
            prev.map((x) => (x.id === t.id ? t : x)),
          );
          pushActivity("UPDATE", t.title);
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "tasks", filter: `user_id=eq.${userId}` },
        (payload) => {
          const t = payload.old as { id: string; title?: string };
          queryClient.setQueryData(TASKS_KEY(userId), (prev: Task[] = []) =>
            prev.filter((x) => x.id !== t.id),
          );
          pushActivity("DELETE", t.title ?? "Task");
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

  const addTask = useCallback(
    async (payload: Omit<TaskInsert, "user_id">) => {
      if (!userId) return;
      const result = await createTask({ ...payload, user_id: userId });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(payload.is_daily ? "Daily task added" : "Task added");
    },
    [userId],
  );

  const editTask = useCallback(
    async (id: string, updates: TaskUpdate) => {
      if (!userId) return;
      queryClient.setQueryData(TASKS_KEY(userId), (prev: Task[] = []) =>
        prev.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      );
      const result = await updateTask(id, updates);
      if (result.error) {
        toast.error(result.error);
        refetch();
        return;
      }
      toast.success("Task updated");
    },
    [userId, queryClient, refetch],
  );

  const toggleTask = useCallback(
    async (task: Task) => {
      if (!userId) return;
      const next = task.status === "Completed" ? "Pending" : "Completed";
      queryClient.setQueryData(TASKS_KEY(userId), (prev: Task[] = []) =>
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
      if (!userId) return;
      queryClient.setQueryData(TASKS_KEY(userId), (prev: Task[] = []) =>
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
