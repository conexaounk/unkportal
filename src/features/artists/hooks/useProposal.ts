import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { artistWorkerRequest } from "../lib/workerApi";
import {
  normalizeScope,
  proposalTotal,
  sendBlocker,
  type ProposalRow,
  type ProposalScope,
} from "../lib/proposal";

type WorkerCollection<T> = { data: T[]; limit?: number; offset?: number };

type WorkerRequest = {
  id: string;
  source_intake_id: string | null;
};

type WorkerCatalogService = {
  id: string;
  name: string;
  description: string | null;
  deliverables: unknown;
  billing_unit: string | null;
  unit_price: number | null;
  active: boolean | null;
  order: number | null;
};

export type CatalogService = WorkerCatalogService & {
  suggested_price: number | null;
};

type WorkerInvestmentRange = {
  id: string;
  label: string;
  active: boolean | null;
  order: number | null;
};

type WorkerProposal = Omit<ProposalRow, "scope"> & { scope: unknown };

function proposalRow(row: WorkerProposal): ProposalRow {
  return {
    ...row,
    scope: normalizeScope(row.scope),
  };
}

async function proposalsForRequest(requestId: string): Promise<ProposalRow[]> {
  const response = await artistWorkerRequest<WorkerCollection<WorkerProposal>>(
    `/api/app/artistic-service-proposals?request_id=${encodeURIComponent(requestId)}&order=version&direction=desc`,
  );
  return response.data.map(proposalRow);
}

export const proposalQuery = (intakeId: string) =>
  queryOptions({
    queryKey: ["artist", intakeId, "proposal"],
    queryFn: async () => {
      const [request, catalog, ranges] = await Promise.all([
        artistWorkerRequest<WorkerCollection<WorkerRequest>>(
          `/api/app/artistic-service-requests?source_intake_id=${encodeURIComponent(intakeId)}&limit=1`,
        ),
        artistWorkerRequest<WorkerCollection<WorkerCatalogService>>(
          "/api/app/service-catalog?active=true&order=order&direction=asc",
        ),
        artistWorkerRequest<WorkerCollection<WorkerInvestmentRange>>(
          "/api/app/investment-ranges?active=true&order=order&direction=asc",
        ),
      ]);
      const requestId = request.data[0]?.id ?? null;
      const proposals = requestId ? await proposalsForRequest(requestId) : [];
      return {
        requestId,
        catalog: catalog.data.map((service) => ({
          ...service,
          suggested_price: service.unit_price,
          description: service.description ?? "",
          billing_unit: service.billing_unit ?? "projeto",
          deliverables: Array.isArray(service.deliverables) ? service.deliverables : [],
        })),
        ranges: ranges.data,
        proposals,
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

      const response = await artistWorkerRequest<{
        id: string;
        requestId: string;
        version?: number;
        total: number;
      }>("/api/artist-proposals/draft", {
        method: "POST",
        body: JSON.stringify({
          intakeId,
          id: draft.id,
          title,
          valid_until: draft.valid_until,
          scope: JSON.parse(JSON.stringify(draft.scope)),
        }),
      });
      const proposals = await proposalsForRequest(response.requestId);
      const saved = proposals.find((proposal) => proposal.id === response.id);
      if (!saved) throw new Error("O rascunho foi salvo, mas não pôde ser recarregado.");
      return saved;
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
      await artistWorkerRequest(`/api/artist-proposals/${encodeURIComponent(proposal.id)}/send`, {
        method: "POST",
      });
    },
    onSuccess: refresh,
  });
  return { save, send };
}
