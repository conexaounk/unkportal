import { z } from "zod";

const publicEnvSchema = z.object({
  VITE_SUPABASE_URL: z.string().trim().url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1),
  VITE_UNK_API_URL: z.string().trim().url().default("https://api.sejaunk.app"),
});

const parsedEnv = publicEnvSchema.parse(import.meta.env);

export const env = {
  supabaseUrl: parsedEnv.VITE_SUPABASE_URL,
  supabasePublishableKey: parsedEnv.VITE_SUPABASE_PUBLISHABLE_KEY,
  unkApiUrl: parsedEnv.VITE_UNK_API_URL.replace(/\/+$/, ""),
};
