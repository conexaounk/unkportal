import type { PagesFunctionContext } from "../../../src/features/artists/server/types";
import { saveArtistProposalDraft } from "../../../src/features/artists/server/proposals";

export function onRequestPost({ request, env }: PagesFunctionContext): Promise<Response> {
  return saveArtistProposalDraft(request, env);
}
