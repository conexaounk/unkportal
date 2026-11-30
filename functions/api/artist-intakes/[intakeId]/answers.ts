import type { PagesFunctionContext } from "../../../../src/features/artists/server/types";
import { getArtistAnswers } from "../../../../src/features/artists/server/worker";

export function onRequestGet({ request, env, params }: PagesFunctionContext): Promise<Response> {
  const intakeId = params.intakeId;
  if (typeof intakeId !== "string") {
    return Promise.resolve(Response.json({ error: "Artista não encontrado." }, { status: 404 }));
  }
  return getArtistAnswers(request, env, intakeId);
}
