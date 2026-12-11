import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { artistWorkerServerRequest } from "./workerServer";
import { dossierInputSchema, generatedDossierSchema } from "./dossier";

export const generateArtistDossier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => dossierInputSchema.parse(input))
  .handler(async ({ data }) => {
    const response = await artistWorkerServerRequest<{ dossier: unknown }>(
      "/api/hermes/generate",
      {
        method: "POST",
        body: JSON.stringify({
          intakeId: data.intakeId,
          task: "branding",
          answers: data.answers,
          notes: data.extraNotes,
        }),
      },
    );
    return { dossier: generatedDossierSchema.parse(response.dossier) };
  });
