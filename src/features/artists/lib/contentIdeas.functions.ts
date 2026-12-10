import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { artistWorkerServerRequest } from "./workerServer";
import { z } from "zod";

const inputSchema = z.object({ intakeId: z.string().uuid() });
const ideaSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(1200),
  caption: z.string().max(2200),
  script: z.string().max(5000),
  hashtags: z.string().max(500),
});

export const generateArtistContentIdea = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: allowed, error } = await context.supabase.rpc("unk_artist_admin");
    if (error || !allowed) throw new Error("Apenas gestores autorizados podem gerar ideias.");

    const response = await artistWorkerServerRequest<{ idea: unknown }>(
      "/api/hermes/generate",
      {
        method: "POST",
        body: JSON.stringify({ intakeId: data.intakeId, task: "instagram" }),
      },
    );
    return { idea: ideaSchema.parse(response.idea) };
  });
