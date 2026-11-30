import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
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
      const { data, error } = await supabase
        .from("unk_artist_dossiers")
        .select("document, published_document, published_at, updated_at, revision")
        .eq("intake_id", intakeId)
        .maybeSingle();
      if (error) throw new Error("Não foi possível carregar o dossiê do artista.");
      if (!data) {
        return {
          document: normalizeDossier(null, artistName),
          publishedDocument: null,
          publishedAt: null,
          updatedAt: null,
          revision: 0,
          exists: false,
        };
      }
      return {
        document: normalizeDossier(data.document, artistName),
        publishedDocument: data.published_document
          ? normalizeDossier(data.published_document, artistName)
          : null,
        publishedAt: data.published_at,
        updatedAt: data.updated_at,
        revision: data.revision,
        exists: true,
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
    mutationFn: async (input: {
      document: Dossier;
      publish: boolean;
      expectedRevision: number;
    }) => {
      const payload = JSON.parse(JSON.stringify(input.document)) as Json;
      const { error } = await supabase.rpc("unk_save_artist_dossier", {
        p_intake_id: intakeId,
        p_document: payload,
        p_publish: input.publish,
        p_expected_revision: input.expectedRevision,
      });
      if (error) throw new Error(error.message);
      const { data: verified, error: verifyError } = await supabase
        .from("unk_artist_dossiers")
        .select("revision, published_at")
        .eq("intake_id", intakeId)
        .single();
      if (verifyError || !verified) {
        throw new Error("O salvamento foi enviado, mas não foi possível confirmar a gravação.");
      }
      return verified;
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["artist", intakeId, "dossier"] }),
        qc.invalidateQueries({ queryKey: ["artists"] }),
      ]);
    },
  });

  const unpublish = useMutation({
    mutationFn: async (expectedRevision: number) => {
      const { error } = await supabase.rpc("unk_unpublish_artist_dossier", {
        p_intake_id: intakeId,
        p_expected_revision: expectedRevision,
      });
      if (error) throw new Error(error.message);
    },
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
      const path = `${intakeId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("unk-artist-brand-covers").upload(path, file, {
        cacheControl: "31536000",
        contentType: file.type,
        upsert: false,
      });
      if (error) throw new Error(error.message);
      return supabase.storage.from("unk-artist-brand-covers").getPublicUrl(path).data.publicUrl;
    },
  });

  const saveSummary = useMutation({
    mutationFn: async ({ summary, artistName }: { summary: string; artistName: string }) => {
      const { data, error: readError } = await supabase
        .from("unk_artist_dossiers")
        .select("document,revision")
        .eq("intake_id", intakeId)
        .maybeSingle();
      if (readError) throw new Error(readError.message);
      const base =
        data?.document && typeof data.document === "object" && !Array.isArray(data.document)
          ? (data.document as Record<string, unknown>)
          : { ...emptyDossier(artistName) };
      const document = summaryDocument(base, summary);
      const { error: saveError } = await supabase.rpc("unk_save_artist_dossier", {
        p_intake_id: intakeId,
        p_document: JSON.parse(JSON.stringify(document)) as Json,
        p_publish: false,
        p_expected_revision: data?.revision ?? 0,
      });
      if (saveError) throw new Error(saveError.message);
      const { data: check, error: checkError } = await supabase
        .from("unk_artist_dossiers")
        .select("document")
        .eq("intake_id", intakeId)
        .single();
      if (
        checkError ||
        !check.document ||
        typeof check.document !== "object" ||
        Array.isArray(check.document) ||
        check.document.summary !== document.summary
      ) {
        throw new Error("Não foi possível confirmar o resumo salvo.");
      }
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
