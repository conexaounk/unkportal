import { queryOptions } from "@tanstack/react-query";
import { artistWorkerBlobRequest, artistWorkerRequest } from "../lib/workerApi";
import type { Answers } from "../lib/model";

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

export const answersQuery = (intakeId: string) =>
  queryOptions({
    queryKey: ["artist", intakeId, "answers"],
    queryFn: async (): Promise<AnswersData> => {
      return artistWorkerRequest<AnswersData>(`/api/artist-intakes/${intakeId}/answers`);
    },
  });

export async function signedLogoUrl(path: string) {
  const blob = await artistWorkerBlobRequest(
    `/api/artist-intakes/logo?path=${encodeURIComponent(path)}`,
  );
  return URL.createObjectURL(blob);
}
