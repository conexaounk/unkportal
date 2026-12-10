import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { artistWorkerServerRequest } from "./workerServer";
import { dossierInputSchema } from "./dossier";

export const generateArtistDossier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => dossierInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc("unk_artist_admin");
    if (roleError || !allowed) {
      throw new Error("Apenas gestores autorizados podem gerar dossiês.");
    }
    const artist = await artistWorkerServerRequest<{ artistName: string; genre: string }>(
      `/api/artist-intakes/${encodeURIComponent(data.intakeId)}/answers`,
    );
    if (!artist.artistName) {
      throw new Error("Artista não encontrado ou sem acesso.");
    }
    const { requestGeneratedDossier } = await import("./dossier.server");
    const dossier = await requestGeneratedDossier({
      artistName: artist.artistName,
      genre: artist.genre,
      answers: data.answers,
      extraNotes: data.extraNotes,
      signal: getRequest().signal,
    });
    return { dossier };
  });
