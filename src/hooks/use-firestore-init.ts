import { useEffect } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export function useSupabaseInit(user: User | null) {
  useEffect(() => {
    if (!user) return;
    const uid = user.id;
    const name = user.user_metadata?.display_name ?? user.email?.split("@")[0] ?? "User";

    // The DB trigger handles creation on signup.
    // This upsert is a safety net for existing users or if the trigger missed.
    async function init() {
      await Promise.allSettled([
        supabase
          .from("settings")
          .upsert(
            { user_id: uid, display_name: name },
            { onConflict: "user_id", ignoreDuplicates: true },
          ),
        supabase
          .from("streaks")
          .upsert({ user_id: uid }, { onConflict: "user_id", ignoreDuplicates: true }),
        supabase
          .from("portfolio")
          .upsert({ user_id: uid, name }, { onConflict: "user_id", ignoreDuplicates: true }),
        supabase
          .from("friends")
          .upsert({ user_id: uid }, { onConflict: "user_id", ignoreDuplicates: true }),
        supabase
          .from("teams")
          .upsert({ user_id: uid }, { onConflict: "user_id", ignoreDuplicates: true }),
        supabase
          .from("daily_repeat")
          .upsert({ user_id: uid }, { onConflict: "user_id", ignoreDuplicates: true }),
      ]);
    }

    init();
  }, [user?.id]);
}

// Keep old name as alias
export const useFirestoreInit = useSupabaseInit;
