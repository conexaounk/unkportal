import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { artistWorkerServerRequest } from "./workerServer";
import { summaryInputSchema } from "./summary";

const summaryResponseSchema = z.object({
  summary: z.string().trim().min(1).max(12000),
});

export const generateArtistSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => summaryInputSchema.parse(input))
  .handler(async ({ data }) => {
    const response = await artistWorkerServerRequest<unknown>("/api/hermes/generate", {
      method: "POST",
      body: JSON.stringify({
        intakeId: data.intakeId,
        task: "summary",
        answers: data.answers,
      }),
    });
    return summaryResponseSchema.parse(response);
  });
