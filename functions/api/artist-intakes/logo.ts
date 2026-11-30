import type { PagesFunctionContext } from "../../../src/features/artists/server/types";
import {
  getArtistIntakeLogo,
  uploadArtistIntakeLogo,
} from "../../../src/features/artists/server/worker";

export function onRequestGet({ request, env }: PagesFunctionContext): Promise<Response> {
  return getArtistIntakeLogo(request, env);
}

export function onRequestPost({ request, env }: PagesFunctionContext): Promise<Response> {
  return uploadArtistIntakeLogo(request, env);
}
