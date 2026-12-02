import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type UserRole = "admin" | "member" | "demo";

interface AuthState {
  user: User | null;
  loading: boolean;
  role: UserRole;
  isAdmin: boolean;
  signOut: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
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
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const updateDisplayName = useCallback(
    async (name: string) => {
      await supabase.auth.updateUser({ data: { display_name: name } });
      if (user) {
        await supabase.from("profiles").update({ display_name: name }).eq("id", user.id);
      }
      const {
        data: { user: updated },
      } = await supabase.auth.getUser();
      setUser(updated);
    },
    [user],
  );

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
