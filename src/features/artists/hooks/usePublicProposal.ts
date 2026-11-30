import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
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
      const { data, error } = await supabase.rpc("get_artistic_proposal_by_token", {
        p_token: token,
      });
      if (error) throw new Error("Proposta indisponível. Confira o link com seu gestor.");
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
      const { error } = await supabase.rpc("respond_to_artistic_proposal", {
        p_token: token,
        p_decision: decision,
        p_name: name.trim() || undefined,
        p_comment: comment.trim() || undefined,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["public-proposal", token] }),
  });
}
