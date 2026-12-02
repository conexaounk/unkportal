import type { Tables } from "@/integrations/supabase/types";

export type Intake = Pick<
  Tables<"artist_intakes">,
  | "id"
  | "artist_name"
  | "genre"
  | "status"
  | "created_at"
  | "submitted_at"
  | "artist_user_id"
  | "logo_path"
  | "workspace_released_at"
>;
export type Proposal = Pick<
  Tables<"artistic_service_proposals">,
  "id" | "request_id" | "status" | "title" | "total" | "version" | "sent_at" | "accepted_at"
>;
export type Contract = Pick<
  Tables<"unk_artist_contracts">,
  | "id"
  | "intake_id"
  | "status"
  | "kind"
  | "modules"
  | "starts_on"
  | "ends_on"
  | "paid_amount"
  | "paid_at"
  | "payment_method"
  | "payment_reference"
  | "total"
>;

export type ArtistSummary = Intake & {
  avatarUrl: string | null;
  requestId: string | null;
  proposal: Proposal | null;
  contract: Contract | null;
  stage: number;
};

export const intakeStatusLabels: Record<string, string> = {
  draft: "Link preparado",
  in_progress: "Em andamento",
  completed: "Respostas recebidas",
  revoked: "Link encerrado",
};
