import { useMutation, useQueryClient, queryOptions } from "@tanstack/react-query";
import { artistWorkerAssetUrl, artistWorkerRequest } from "../lib/workerApi";
import { emptyDossier, normalizeDossier, type Dossier } from "../lib/artist-program";
import { summaryDocument } from "../lib/summary";

export type DossierRecord = {
  document: Dossier;
  publishedDocument: Dossier | null;
  publishedAt: string | null;
  updatedAt: string | null;
  revision: number;
  exists: boolean;
};

export const dossierQuery = (intakeId: string, artistName = "") =>
  queryOptions({
    queryKey: ["artist", intakeId, "dossier"],
    queryFn: async (): Promise<DossierRecord> => {
      const data = await artistWorkerRequest<
        Omit<DossierRecord, "document" | "publishedDocument"> & {
          document: unknown;
          publishedDocument: unknown;
        }
      >(`/api/artist-intakes/${encodeURIComponent(intakeId)}/dossier`);
      return {
        document: normalizeDossier(data.document, artistName),
        publishedDocument: data.publishedDocument
          ? normalizeDossier(data.publishedDocument, artistName)
          : null,
        publishedAt: data.publishedAt,
        updatedAt: data.updatedAt,
        revision: data.revision,
        exists: data.exists,
      };
    },
  });

const COVER_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function useDossierActions(intakeId: string) {
  const qc = useQueryClient();

  const save = useMutation({
    mutationFn: async (input: { document: Dossier; publish: boolean; expectedRevision: number }) =>
      artistWorkerRequest<{ revision: number }>(
        `/api/artist-intakes/${encodeURIComponent(intakeId)}/dossier`,
        {
          method: "PUT",
          body: JSON.stringify({
            document: input.document,
            publish: input.publish,
            expectedRevision: input.expectedRevision,
          }),
        },
      ),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["artist", intakeId, "dossier"] }),
        qc.invalidateQueries({ queryKey: ["artists"] }),
      ]);
    },
  });

  const unpublish = useMutation({
    mutationFn: async (expectedRevision: number) =>
      artistWorkerRequest<{ revision: number }>(
        `/api/artist-intakes/${encodeURIComponent(intakeId)}/dossier/unpublish`,
        { method: "POST", body: JSON.stringify({ expectedRevision }) },
      ),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["artist", intakeId, "dossier"] }),
        qc.invalidateQueries({ queryKey: ["artists"] }),
      ]);
    },
  });

  const uploadCover = useMutation({
    mutationFn: async (file: File) => {
      const ext = COVER_TYPES[file.type];
      if (!ext) throw new Error("Escolha uma imagem JPG, PNG ou WebP.");
      if (file.size > 8 * 1024 * 1024) throw new Error("A imagem deve ter no máximo 8 MB.");
      const key = `artist/${intakeId}/dossier-covers/${crypto.randomUUID()}.${ext}`;
      const form = new FormData();
      form.set("key", key);
      form.set("file", file, file.name);
      await artistWorkerRequest("/api/app/files/artist-files", { method: "POST", body: form });
      return artistWorkerAssetUrl(
        `/api/artist-intakes/${encodeURIComponent(intakeId)}/dossier/cover?key=${encodeURIComponent(key)}`,
      );
    },
  });

  const saveSummary = useMutation({
    mutationFn: async ({ summary, artistName }: { summary: string; artistName: string }) => {
      const current = await artistWorkerRequest<DossierRecord>(
        `/api/artist-intakes/${encodeURIComponent(intakeId)}/dossier`,
      );
      const document = summaryDocument(
        current.document && typeof current.document === "object"
          ? current.document
          : emptyDossier(artistName),
        summary,
      );
      await artistWorkerRequest<{ revision: number }>(
        `/api/artist-intakes/${encodeURIComponent(intakeId)}/dossier`,
        {
          method: "PUT",
          body: JSON.stringify({ document, publish: false, expectedRevision: current.revision }),
        },
      );
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["artist", intakeId, "dossier"] }),
        qc.invalidateQueries({ queryKey: ["artists"] }),
      ]);
    },
  });

  return { save, unpublish, uploadCover, saveSummary };
}
