import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Answers } from "../lib/model";
import type { Json } from "@/integrations/supabase/types";

export type Attachment = { name: string; path: string | null; url: string | null };
export type AnswersData = {
  answers: Answers;
  logoPath: string | null;
  logoName: string | null;
  request: {
    id: string;
    project: Record<string, unknown>;
    identity: Record<string, unknown>;
    links: Record<string, string>;
    needs: string[];
    objectives: Record<string, unknown>;
    attachments: Attachment[];
    email: string;
    whatsapp: string;
    city: string | null;
  } | null;
};

const rec = (v: Json): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

export const answersQuery = (intakeId: string) =>
  queryOptions({
    queryKey: ["artist", intakeId, "answers"],
    queryFn: async (): Promise<AnswersData> => {
      const { data: intake, error } = await supabase
        .from("artist_intakes")
        .select("answers, logo_path, logo_name")
        .eq("id", intakeId)
        .single();
      if (error) throw new Error("Não foi possível carregar as respostas.");
      const { data: req, error: requestError } = await supabase
        .from("artistic_service_requests")
        .select(
          "id, project_info, identity_info, links, needs, objectives, attachments, email, whatsapp, city_state",
        )
        .eq("source_intake_id", intakeId)
        .maybeSingle();
      if (requestError) throw new Error("Não foi possível carregar a solicitação do artista.");
      const attachments = Array.isArray(req?.attachments)
        ? req.attachments.map((a) => {
            const r = rec(a);
            return {
              name: String(r.name ?? r.file_name ?? "Anexo"),
              path: typeof r.path === "string" ? r.path : null,
              url: typeof r.url === "string" ? r.url : null,
            };
          })
        : [];
      return {
        answers: rec(intake.answers) as Answers,
        logoPath: intake.logo_path,
        logoName: intake.logo_name,
        request: req
          ? {
              id: req.id,
              project: rec(req.project_info),
              identity: rec(req.identity_info),
              needs: req.needs ?? [],
              objectives: rec(req.objectives),
              attachments,
              links: Object.fromEntries(
                Object.entries(rec(req.links)).map(([k, v]) => [k, String(v)]),
              ),
              email: req.email,
              whatsapp: req.whatsapp,
              city: req.city_state,
            }
          : null,
      };
    },
  });

export async function signedLogoUrl(path: string) {
  const { data, error } = await supabase.storage
    .from("artist-intake-logos")
    .createSignedUrl(path, 300);
  if (error || !data) throw new Error("Não foi possível abrir o arquivo.");
  return data.signedUrl;
}
