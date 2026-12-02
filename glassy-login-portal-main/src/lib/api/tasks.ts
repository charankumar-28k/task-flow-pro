/**
 * tasks.ts — Typed API layer for task operations
 *
 * All Supabase task interactions go through here.
 * UI components import from this module — never call supabase directly for tasks.
 *
 * Demonstrates: API integration, typed responses, error normalisation
 */

import { supabase } from "@/integrations/supabase/client";

export type TaskPriority = "High" | "Medium" | "Low";
export type TaskStatus = "In Progress" | "Pending" | "Completed" | "Overdue";

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export type TaskInsert = Omit<Task, "id" | "created_at" | "updated_at">;
export type TaskUpdate = Partial<Omit<Task, "id" | "user_id" | "created_at" | "updated_at">>;

export interface ApiResult<T> {
  data: T | null;
  error: string | null;
}

function normaliseError(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === "object" && e !== null && "message" in e) return String((e as any).message);
  return "An unexpected error occurred";
}

/** Fetch all tasks for the authenticated user, ordered by due_date */
export async function fetchTasks(): Promise<ApiResult<Task[]>> {
  try {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("due_date", { ascending: true });
    if (error) return { data: null, error: normaliseError(error) };
    return { data: (data ?? []) as Task[], error: null };
  } catch (e) {
    return { data: null, error: normaliseError(e) };
  }
}

/** Fetch a single task by id */
export async function fetchTask(id: string): Promise<ApiResult<Task>> {
  try {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("id", id)
      .single();
    if (error) return { data: null, error: normaliseError(error) };
    return { data: data as Task, error: null };
  } catch (e) {
    return { data: null, error: normaliseError(e) };
  }
}

/** Create a new task */
export async function createTask(payload: TaskInsert): Promise<ApiResult<Task>> {
  try {
    const { data, error } = await supabase
      .from("tasks")
      .insert(payload)
      .select()
      .single();
    if (error) return { data: null, error: normaliseError(error) };
    return { data: data as Task, error: null };
  } catch (e) {
    return { data: null, error: normaliseError(e) };
  }
}

/** Update fields on an existing task */
export async function updateTask(id: string, updates: TaskUpdate): Promise<ApiResult<Task>> {
  try {
    const { data, error } = await supabase
      .from("tasks")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) return { data: null, error: normaliseError(error) };
    return { data: data as Task, error: null };
  } catch (e) {
    return { data: null, error: normaliseError(e) };
  }
}

/** Toggle a task between Completed and Pending */
export async function toggleTaskComplete(task: Task): Promise<ApiResult<Task>> {
  const next: TaskStatus = task.status === "Completed" ? "Pending" : "Completed";
  return updateTask(task.id, { status: next });
}

/** Delete a task by id */
export async function deleteTask(id: string): Promise<ApiResult<null>> {
  try {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) return { data: null, error: normaliseError(error) };
    return { data: null, error: null };
  } catch (e) {
    return { data: null, error: normaliseError(e) };
  }
}

/** Seed sample tasks for a new user with no tasks */
export async function seedSampleTasks(userId: string): Promise<void> {
  const { data: existing } = await supabase
    .from("tasks")
    .select("id", { head: true, count: "exact" });
  if ((existing as any)?.length > 0) return;

  const d = (offset: number) =>
    new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

  const samples: TaskInsert[] = [
    { user_id: userId, title: "UI/UX Design for Website",  description: "Redesign the landing page with new glassmorphic components.", category: "Work",     priority: "High",   status: "In Progress", due_date: d(0)  },
    { user_id: userId, title: "Project Presentation",      description: "Prepare slide deck for quarterly review.",                    category: "Work",     priority: "Medium", status: "Pending",     due_date: d(1)  },
    { user_id: userId, title: "API Integration",           description: "Connect front-end to the new REST endpoints.",                category: "Work",     priority: "High",   status: "In Progress", due_date: d(3)  },
    { user_id: userId, title: "Grocery Shopping",          description: null,                                                          category: "Personal", priority: "Low",    status: "Pending",     due_date: d(4)  },
    { user_id: userId, title: "Read Book",                 description: "Finish 'Deep Work' by Cal Newport.",                          category: "Personal", priority: "Low",    status: "Completed",   due_date: d(5)  },
    { user_id: userId, title: "Workout",                   description: "30 min cardio + strength training.",                          category: "Health",   priority: "Medium", status: "Completed",   due_date: d(5)  },
    { user_id: userId, title: "Learn React.js",            description: "Complete the TanStack Router tutorial.",                      category: "Work",     priority: "Medium", status: "Pending",     due_date: d(6)  },
  ];

  await supabase.from("tasks").insert(samples);
}
