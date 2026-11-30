import type { PagesFunctionContext } from "../../../src/features/artists/server/types";
import { publicArtistProposal } from "../../../src/features/artists/server/proposals";

export function onRequestPost({ request, env }: PagesFunctionContext): Promise<Response> {
  return publicArtistProposal(request, env);
}
