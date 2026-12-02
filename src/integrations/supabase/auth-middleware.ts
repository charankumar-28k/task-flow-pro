import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { supabaseAdmin } from "./client.server";

export const requireSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const request = getRequest();
    if (!request?.headers) throw new Error("Unauthorized: No request headers");

    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) throw new Error("Unauthorized: Missing token");

    const token = authHeader.replace("Bearer ", "");
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) throw new Error("Unauthorized: Invalid token");

    return next({
      context: {
        userId: data.user.id,
        email: data.user.email ?? null,
        displayName: data.user.user_metadata?.display_name ?? null,
      },
    });
  },
);

export const requireFirebaseAuth = requireSupabaseAuth;
