import type { PagesFunctionContext } from "../../../src/features/artists/server/types";
import { saveManagedArtistIntake } from "../../../src/features/artists/server/worker";

export function onRequestPost({ request, env }: PagesFunctionContext): Promise<Response> {
  return saveManagedArtistIntake(request, env);
}
