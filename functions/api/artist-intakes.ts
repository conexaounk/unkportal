import type { PagesFunctionContext } from "../../src/features/artists/server/types";
import { createArtistIntake, getArtistIntakes } from "../../src/features/artists/server/worker";

export function onRequestGet({ request, env }: PagesFunctionContext): Promise<Response> {
  return getArtistIntakes(request, env);
}

export function onRequestPost({ request, env }: PagesFunctionContext): Promise<Response> {
  return createArtistIntake(request, env);
}
