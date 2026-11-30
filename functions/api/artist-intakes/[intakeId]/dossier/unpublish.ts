import type { PagesFunctionContext } from "../../../../../src/features/artists/server/types";
import { unpublishArtistDossier } from "../../../../../src/features/artists/server/dossiers";

export function onRequestPost({ request, env, params }: PagesFunctionContext): Promise<Response> {
  const intakeId = params.intakeId;
  if (typeof intakeId !== "string") {
    return Promise.resolve(Response.json({ error: "Artista não encontrado." }, { status: 404 }));
  }
  return unpublishArtistDossier(request, env, intakeId);
}
