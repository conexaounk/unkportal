import type { PagesFunctionContext } from "../../../../src/features/artists/server/types";
import { createArtistServiceRequest } from "../../../../src/features/artists/server/proposals";

export function onRequestPost({ request, env, params }: PagesFunctionContext): Promise<Response> {
  const intakeId = params.intakeId;
  if (typeof intakeId !== "string") {
    return Promise.resolve(
      Response.json({ error: "Pré-cadastro não encontrado." }, { status: 404 }),
    );
  }
  return createArtistServiceRequest(request, env, intakeId);
}
