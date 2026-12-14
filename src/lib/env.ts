import { z } from "zod";

const publicEnvSchema = z.object({
  VITE_SUPABASE_URL: z.string().trim().url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().trim().optional(),
  VITE_SUPABASE_ANON_KEY: z.string().trim().optional(),
  VITE_UNK_API_URL: z.string().trim().url().default("https://api.sejaunk.app"),
});

const parsedEnv = publicEnvSchema.parse(import.meta.env);
const supabasePublishableKey =
  parsedEnv.VITE_SUPABASE_PUBLISHABLE_KEY || parsedEnv.VITE_SUPABASE_ANON_KEY;

if (!supabasePublishableKey) {
  throw new Error(
    "Defina VITE_SUPABASE_PUBLISHABLE_KEY ou VITE_SUPABASE_ANON_KEY na configuração de build do frontend.",
  );
}

export const env = {
  supabaseUrl: parsedEnv.VITE_SUPABASE_URL,
  supabasePublishableKey,
  unkApiUrl: parsedEnv.VITE_UNK_API_URL.replace(/\/+$/, ""),
};
