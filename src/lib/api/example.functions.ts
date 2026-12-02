import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getServerConfig } from "../config.server";

// Example server function using Firebase auth.
// The .handler body runs server-only.
// For protected endpoints, use requireFirebaseAuth middleware from
// @/integrations/supabase/auth-middleware (which now wraps Firebase).

export const getGreeting = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: z.string().min(1) }))
  .handler(async ({ data }) => {
    const config = getServerConfig();
    return {
      greeting: `Hello, ${data.name}!`,
      mode: config.nodeEnv ?? "unknown",
    };
  });
