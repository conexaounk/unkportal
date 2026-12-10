import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { artistWorkerRequest } from "../lib/workerApi";
import { journeyStage } from "../lib/journey";
import type { ArtistSummary } from "../lib/types";

type WorkerArtistsResponse = ArtistSummary[];

type WorkerIntakeResponse = {
  id: string;
  token: string;
};

async function fetchArtists(): Promise<ArtistSummary[]> {
  const rows = await artistWorkerRequest<WorkerArtistsResponse>("/api/artist-intakes");
  return rows.map((row) => ({
    ...row,
    stage:
      row.stage ??
      journeyStage({
        intakeStatus: row.status,
        proposalStatus: row.proposal?.status ?? null,
        contractStatus: row.contract?.status ?? null,
      }),
  }));
}

export const artistsQuery = queryOptions({ queryKey: ["artists"], queryFn: fetchArtists });

export function useCreateIntake() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { artistName: string; genre: string }) => {
      const data = await artistWorkerRequest<WorkerIntakeResponse>("/api/artist-intakes", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!data.token) throw new Error("Não foi possível gerar o link.");
      return `${window.location.origin}/direcao/convite/${encodeURIComponent(data.token)}`;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["artists"] }),
  });
}
