import type { PagesFunctionContext } from "../../../../src/features/artists/server/types";
import {
  getArtistDossier,
  saveArtistDossier,
} from "../../../../src/features/artists/server/dossiers";

export function onRequestGet({ request, env, params }: PagesFunctionContext): Promise<Response> {
  const intakeId = params.intakeId;
  if (typeof intakeId !== "string") {
    return Promise.resolve(Response.json({ error: "Artista não encontrado." }, { status: 404 }));
  }
  return getArtistDossier(request, env, intakeId);
}

export function onRequestPut({ request, env, params }: PagesFunctionContext): Promise<Response> {
  const intakeId = params.intakeId;
  if (typeof intakeId !== "string") {
    return Promise.resolve(Response.json({ error: "Artista não encontrado." }, { status: 404 }));
  }
  return saveArtistDossier(request, env, intakeId);
}
