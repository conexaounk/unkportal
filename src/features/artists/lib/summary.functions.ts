import { z } from "zod";
import { artistWorkerRequest } from "./workerApi";
import { summaryInputSchema } from "./summary";

const summaryResponseSchema = z.object({
  summary: z.string().trim().min(1).max(12000),
});

export async function generateArtistSummary(input: unknown) {
  const data = summaryInputSchema.parse(input);
  const response = await artistWorkerRequest<unknown>("/api/hermes/generate", {
    method: "POST",
    body: JSON.stringify({
      intakeId: data.intakeId,
      task: "summary",
      answers: data.answers,
    }),
  });
  return summaryResponseSchema.parse(response);
}
