import type { PagesFunctionContext } from "../../../src/features/artists/server/types";
import { publicArtistIntake } from "../../../src/features/artists/server/worker";

export function onRequestPost({ request, env }: PagesFunctionContext): Promise<Response> {
  return publicArtistIntake(request, env);
}
