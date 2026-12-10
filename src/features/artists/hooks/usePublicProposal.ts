import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { artistWorkerRequest } from "../lib/workerApi";
import { normalizeScope } from "../lib/proposal";

const publicProposalSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  version: z.number(),
  status: z.string(),
  total: z.number(),
  valid_until: z.string().nullable(),
  accepted_name: z.string().nullable().optional(),
  artist_name: z.string(),
  scope: z.unknown(),
});

export const publicProposalQuery = (token: string) =>
  queryOptions({
    queryKey: ["public-proposal", token],
    retry: false,
    queryFn: async () => {
      if (!z.string().uuid().safeParse(token).success)
        throw new Error("Link de proposta inválido.");
      const data = await artistWorkerRequest<unknown>(
        `/api/artist-proposals/public?token=${encodeURIComponent(token)}`,
      );
      const parsed = publicProposalSchema.safeParse(data);
      if (!parsed.success) throw new Error("Proposta não encontrada ou ainda não enviada.");
      return { ...parsed.data, scope: normalizeScope(parsed.data.scope) };
    },
  });

export function useRespondToProposal(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      decision,
      name,
      comment,
    }: {
      decision: "Aceita" | "Ajustes solicitados" | "Recusada";
      name: string;
      comment: string;
    }) => {
      await artistWorkerRequest(`/api/artist-proposals/respond`, {
        method: "POST",
        body: JSON.stringify({
          token,
          decision,
          name: name.trim() || undefined,
          comment: comment.trim() || undefined,
        }),
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["public-proposal", token] }),
  });
}
