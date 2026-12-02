import { supabase } from "@/integrations/supabase/client";

export async function markOverdueTasks({ data }: { data: { userId: string } }) {
  const today = new Date().toISOString().slice(0, 10);
  await supabase
    .from("tasks")
    .update({ status: "Overdue" })
    .eq("user_id", data.userId)
    .lt("due_date", today)
    .not("status", "eq", "Completed")
    .not("status", "eq", "Overdue");
}

export async function getTaskStats({ data }: { data: { userId: string } }) {
  const { data: tasks } = await supabase
    .from("tasks")
    .select("status, priority, category")
    .eq("user_id", data.userId);

  const total      = tasks?.length ?? 0;
  const completed  = tasks?.filter((t) => t.status === "Completed").length ?? 0;
  const inProgress = tasks?.filter((t) => t.status === "In Progress").length ?? 0;
  const pending    = tasks?.filter((t) => t.status === "Pending").length ?? 0;
  const overdue    = tasks?.filter((t) => t.status === "Overdue").length ?? 0;

  return { total, completed, inProgress, pending, overdue };
}
