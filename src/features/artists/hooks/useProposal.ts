import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json, Tables } from "@/integrations/supabase/types";
import {
  normalizeScope,
  proposalTotal,
  sendBlocker,
  type ProposalRow,
  type ProposalScope,
} from "../lib/proposal";

export type CatalogService = Tables<"artistic_service_catalog">;
export const proposalQuery = (intakeId: string) =>
  queryOptions({
    queryKey: ["artist", intakeId, "proposal"],
    queryFn: async () => {
      const [request, catalog, ranges] = await Promise.all([
        supabase
          .from("artistic_service_requests")
          .select("id")
          .eq("source_intake_id", intakeId)
          .maybeSingle(),
        supabase
          .from("artistic_service_catalog")
          .select("*")
          .eq("active", true)
          .order("sort_order"),
        supabase
          .from("artistic_service_investment_ranges")
          .select("*")
          .eq("active", true)
          .order("sort_order"),
      ]);
      if (request.error || catalog.error || ranges.error)
        throw new Error("Não foi possível carregar a proposta e o catálogo.");
      const proposals = request.data
        ? await supabase
            .from("artistic_service_proposals")
            .select("*")
            .eq("request_id", request.data.id)
            .order("version", { ascending: false })
            .order("created_at", { ascending: false })
        : { data: [], error: null };
      if (proposals.error) throw new Error("Não foi possível carregar o histórico de propostas.");
      return {
        requestId: request.data?.id ?? null,
        catalog: catalog.data ?? [],
        ranges: ranges.data ?? [],
        proposals: (proposals.data ?? []).map((p): ProposalRow => ({
          ...p,
          scope: normalizeScope(p.scope),
        })),
      };
    },
    staleTime: 15000,
  });

export type ProposalDraft = {
  id?: string;
  title: string;
  valid_until: string | null;
  scope: ProposalScope;
};
export function useProposalActions(intakeId: string) {
  const qc = useQueryClient();
  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["artist", intakeId] }),
      qc.invalidateQueries({ queryKey: ["artists"] }),
    ]);
  };
  const save = useMutation({
    mutationFn: async (draft: ProposalDraft) => {
      const title = draft.title.trim();
      if (title.length < 3) throw new Error("Dê um título à proposta.");
      if (
        draft.scope.services.some(
          (s) =>
            !Number.isFinite(s.unit_price) ||
            s.unit_price < 0 ||
            !Number.isFinite(s.quantity) ||
            s.quantity <= 0,
        )
      )
        throw new Error("Revise preços e quantidades dos serviços.");
      const { data: requestId, error: requestError } = await supabase.rpc(
        "create_artistic_service_request_from_intake",
        { p_intake_id: intakeId },
      );
      if (requestError || !requestId)
        throw new Error(requestError?.message ?? "Não foi possível preparar a solicitação.");
      const scope = {
        ...draft.scope,
        services: draft.scope.services.map((s) => ({ ...s, total: s.unit_price * s.quantity })),
      };
      const payload = {
        title,
        valid_until: draft.valid_until,
        scope: JSON.parse(JSON.stringify(scope)) as Json,
        total: proposalTotal(scope.services),
      };
      if (draft.id) {
        const { data, error } = await supabase
          .from("artistic_service_proposals")
          .update(payload)
          .eq("id", draft.id)
          .eq("status", "Rascunho")
          .select("*")
          .single();
        if (error || !data)
          throw new Error(
            "O rascunho não pôde ser salvo. Recarregue para conferir o status atual.",
          );
        return { ...data, scope: normalizeScope(data.scope) };
      }
      const { data: latest, error: latestError } = await supabase
        .from("artistic_service_proposals")
        .select("version")
        .eq("request_id", requestId)
        .order("version", { ascending: false })
        .limit(1);
      if (latestError) throw new Error("Não foi possível conferir a versão atual.");
      const { data, error } = await supabase
        .from("artistic_service_proposals")
        .insert({
          ...payload,
          request_id: requestId,
          status: "Rascunho",
          version: (latest?.[0]?.version ?? 0) + 1,
        })
        .select("*")
        .single();
      if (error || !data) throw new Error(error?.message ?? "Não foi possível criar o rascunho.");
      return { ...data, scope: normalizeScope(data.scope) };
    },
    onSuccess: refresh,
  });
  const send = useMutation({
    mutationFn: async (proposal: ProposalRow) => {
      const blocker = sendBlocker({
        title: proposal.title,
        ...proposal.scope,
        total: proposalTotal(proposal.scope.services),
      });
      if (blocker) throw new Error(blocker);
      const { error } = await supabase.rpc("send_artistic_service_proposal", {
        p_proposal_id: proposal.id,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: refresh,
  });
  return { save, send };
}
