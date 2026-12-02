import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type UserRole = "admin" | "member" | "demo";

export interface User {
  id: string;
  email: string;
  display_name?: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  role: UserRole;
  isAdmin: boolean;
  signOut: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
}

function toUser(u: SupabaseUser): User {
  return {
    id: u.id,
    email: u.email ?? "",
    display_name: u.user_metadata?.display_name ?? u.email?.split("@")[0],
  };
}

function deriveRole(user: User | null): UserRole {
  if (!user) return "member";
  if (user.email === "demo@taskflow.app") return "demo";
  return "member";
}

const Ctx = createContext<AuthState>({
  user: null,
  loading: true,
  role: "member",
  isAdmin: false,
  signOut: async () => {},
  updateDisplayName: async () => {},
  updatePassword: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ? toUser(session.user) : null);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ? toUser(session.user) : null);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const updateDisplayName = useCallback(async (name: string) => {
    await supabase.auth.updateUser({ data: { display_name: name } });
    const {
      data: { user: u },
    } = await supabase.auth.getUser();
    if (u) {
      setUser(toUser(u));
      await supabase
        .from("profiles")
        .upsert({ id: u.id, display_name: name }, { onConflict: "id" });
      await supabase
        .from("settings")
        .upsert({ user_id: u.id, display_name: name }, { onConflict: "user_id" });
    }
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    await supabase.auth.updateUser({ password });
  }, []);

  const role = deriveRole(user);

  return (
    <Ctx.Provider
      value={{
        user,
        loading,
        role,
        isAdmin: role === "admin",
        signOut,
        updateDisplayName,
        updatePassword,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
