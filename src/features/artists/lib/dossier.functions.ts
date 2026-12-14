import { artistWorkerRequest } from "./workerApi";
import { dossierInputSchema, generatedDossierSchema } from "./dossier";

export async function generateArtistDossier(input: unknown) {
  const data = dossierInputSchema.parse(input);
  const response = await artistWorkerRequest<{ dossier: unknown }>("/api/hermes/generate", {
    method: "POST",
    body: JSON.stringify({
      intakeId: data.intakeId,
      task: "branding",
      answers: data.answers,
      notes: data.extraNotes,
    }),
  });
  return { dossier: generatedDossierSchema.parse(response.dossier) };
}
