import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { journeyStage } from "../lib/journey";
import type { ArtistSummary, Contract, Intake, Proposal } from "../lib/types";

async function fetchArtists(): Promise<ArtistSummary[]> {
  const { data: intakes, error } = await supabase
    .from("artist_intakes")
    .select(
      "id, artist_name, genre, status, created_at, submitted_at, artist_user_id, logo_path, workspace_released_at",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error("Não foi possível carregar os artistas.");
  const rows: Intake[] = intakes ?? [];
  const ids = rows.map((r) => r.id);
  if (!ids.length) return [];
  const userIds = rows.map((r) => r.artist_user_id).filter((v): v is string => !!v);

  const [requests, contracts, profiles] = await Promise.all([
    supabase
      .from("artistic_service_requests")
      .select("id, source_intake_id")
      .in("source_intake_id", ids),
    supabase
      .from("unk_artist_contracts")
      .select(
        "id, intake_id, status, kind, modules, starts_on, ends_on, paid_amount, paid_at, payment_method, payment_reference, total, created_at",
      )
      .in("intake_id", ids)
      .order("created_at", { ascending: false }),
    userIds.length
      ? supabase.from("profiles").select("id, avatar_url").in("id", userIds)
      : Promise.resolve({ data: [] as { id: string; avatar_url: string | null }[] }),
  ]);
  const reqByIntake = new Map((requests.data ?? []).map((r) => [r.source_intake_id ?? "", r.id]));
  const reqIds = [...reqByIntake.values()];
  const proposals = reqIds.length
    ? await supabase
        .from("artistic_service_proposals")
        .select("id, request_id, status, title, total, version, sent_at, accepted_at")
        .in("request_id", reqIds)
        .order("version", { ascending: false })
    : { data: [] as Proposal[] };

  const propByReq = new Map<string, Proposal>();
  for (const p of proposals.data ?? [])
    if (!propByReq.has(p.request_id)) propByReq.set(p.request_id, p);
  const contractByIntake = new Map<string, Contract>();
  for (const c of contracts.data ?? [])
    if (!contractByIntake.has(c.intake_id)) contractByIntake.set(c.intake_id, c);
  const avatar = new Map((profiles.data ?? []).map((p) => [p.id, p.avatar_url]));

  return rows.map((r) => {
    const requestId = reqByIntake.get(r.id) ?? null;
    const proposal = requestId ? (propByReq.get(requestId) ?? null) : null;
    const contract = contractByIntake.get(r.id) ?? null;
    return {
      ...r,
      avatarUrl: r.artist_user_id ? (avatar.get(r.artist_user_id) ?? null) : null,
      requestId,
      proposal,
      contract,
      stage: journeyStage({
        intakeStatus: r.status,
        proposalStatus: proposal?.status ?? null,
        contractStatus: contract?.status ?? null,
      }),
    };
  });
}

export const artistsQuery = queryOptions({ queryKey: ["artists"], queryFn: fetchArtists });

export function useCreateIntake() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { artistName: string; genre: string }) => {
      const { data, error } = await supabase.rpc("create_artist_intake", {
        p_artist_name: input.artistName,
        p_genre: input.genre,
      });
      const token = (data as { token?: string } | null)?.token;
      if (error || !token) throw new Error("Não foi possível gerar o link.");
      return `${window.location.origin}/direcao/convite/${encodeURIComponent(token)}`;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["artists"] }),
  });
}
