import { z } from "zod";
import { artistWorkerRequest } from "./workerApi";

const inputSchema = z.object({ intakeId: z.string().uuid() });
const ideaSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(1200),
  caption: z.string().max(2200),
  script: z.string().max(5000),
  hashtags: z.string().max(500),
});

export async function generateArtistContentIdea(input: unknown) {
  const data = inputSchema.parse(input);
  const response = await artistWorkerRequest<{ idea: unknown }>("/api/hermes/generate", {
    method: "POST",
    body: JSON.stringify({ intakeId: data.intakeId, task: "instagram" }),
  });
  return { idea: ideaSchema.parse(response.idea) };
}
