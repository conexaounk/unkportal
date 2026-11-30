import type { PagesFunctionContext } from "../../../../src/features/artists/server/types";
import { sendArtistProposal } from "../../../../src/features/artists/server/proposals";

export function onRequestPost({ request, env, params }: PagesFunctionContext): Promise<Response> {
  const proposalId = params.proposalId;
  if (typeof proposalId !== "string") {
    return Promise.resolve(Response.json({ error: "Proposta não encontrada." }, { status: 404 }));
  }
  return sendArtistProposal(request, env, proposalId);
}
