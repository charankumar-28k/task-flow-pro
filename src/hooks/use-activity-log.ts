import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type ActivityKind =
  | "task_created"
  | "task_completed"
  | "task_deleted"
  | "task_updated"
  | "portfolio_saved"
  | "friend_added"
  | "friend_removed"
  | "task_combined"
  | "team_created"
  | "team_task_added"
  | "team_task_toggled"
  | "settings_saved"
  | "sign_in"
  | "sign_out"
  | "streak_earned"
  | "daily_repeat_created"
  | "theme_changed"
  | "section_visited"
  | "quiz_completed"
  | "bank_uploaded"
  | "bank_deleted"
  | "account_created";

export function useActivityLog(userId: string) {
  async function log(kind: ActivityKind, detail: Record<string, unknown> = {}) {
    if (!userId) return;
    const { error } = await supabase
      .from("activity")
      .insert({
        user_id: userId,
        kind,
        detail: detail as import("@/integrations/supabase/types").Json,
      });
    if (error) {
      const sanitized = error.message.replace(/[\r\n]/g, " ");
      console.error("[ActivityLog] Failed:", kind.replace(/[\r\n]/g, " "), sanitized);
    }
  }
  return log;
}

/** Fetch last N activity entries for a user (newest first) */
export async function getRecentActivity(userId: string, limit = 50) {
  const { data } = await supabase
    .from("activity")
    .select("*")
    .eq("user_id", userId)
    .order("ts", { ascending: false })
    .limit(limit);
  return data ?? [];
}

/** Subscribe to real-time activity feed */
export function subscribeActivity(userId: string, onUpdate: (rows: any[]) => void) {
  return supabase
    .channel(`activity:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "activity",
        filter: `user_id=eq.${userId}`,
      },
      async () => {
        const rows = await getRecentActivity(userId);
        onUpdate(rows);
      },
    )
    .subscribe();
}
