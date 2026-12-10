import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { artistWorkerBlobRequest, artistWorkerRequest } from "../lib/workerApi";
import {
  studioCommentSchema,
  studioDecisionSchema,
  studioFileSchema,
  studioStoragePath,
  validateStudioFile,
  type StudioComment,
  type StudioDecision,
  type StudioFile,
} from "../lib/studio";

type WorkerCollection<T> = { data: T[]; limit?: number; offset?: number };

export const studioQuery = (intakeId: string) =>
  queryOptions({
    queryKey: ["artist", intakeId, "studio"],
    queryFn: async () => {
      const [files, decisions] = await Promise.all([
        artistWorkerRequest<WorkerCollection<StudioFile>>(
          `/api/app/artist-workspace-files?intake_id=${encodeURIComponent(intakeId)}&order=updated_at&direction=desc`,
        ),
        artistWorkerRequest<WorkerCollection<StudioDecision>>(
          `/api/app/artist-workspace-decisions?intake_id=${encodeURIComponent(intakeId)}&order=created_at&direction=desc`,
        ),
      ]);
      return { files: files.data, decisions: decisions.data };
    },
  });

export const studioCommentsQuery = (intakeId: string, fileId: string) =>
  queryOptions({
    queryKey: ["artist", intakeId, "studio", "comments", fileId],
    queryFn: async (): Promise<StudioComment[]> => {
      const response = await artistWorkerRequest<WorkerCollection<StudioComment>>(
        `/api/app/artist-workspace-file-comments?intake_id=${encodeURIComponent(intakeId)}&file_id=${encodeURIComponent(fileId)}&order=created_at&direction=asc`,
      );
      return response.data;
    },
  });

async function uploadStudioFile(intakeId: string, file: File): Promise<string> {
  const key = studioStoragePath(intakeId, file.name, crypto.randomUUID());
  const form = new FormData();
  form.set("key", key);
  form.set("file", file);
  await artistWorkerRequest("/api/app/files/artist-files", {
    method: "POST",
    body: form,
  });
  return key;
}

async function removeStudioFile(key: string) {
  await artistWorkerRequest(`/api/app/files/artist-files?key=${encodeURIComponent(key)}`, {
    method: "DELETE",
  });
}

export function useStudioActions(intakeId: string) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ["artist", intakeId, "studio"] });

  const saveFile = useMutation({
    mutationFn: async ({
      name,
      folder,
      file,
      previous,
    }: {
      name: string;
      folder: string;
      file: File | null;
      previous?: StudioFile;
    }) => {
      const values = studioFileSchema.parse({ name, folder });
      if (!file && !previous) throw new Error("Selecione o arquivo.");
      if (file) validateStudioFile(file);

      let uploaded: string | null = null;
      try {
        if (file) uploaded = await uploadStudioFile(intakeId, file);
        const payload = {
          ...values,
          ...(uploaded ? { storage_path: uploaded } : {}),
          ...(previous ? { updated_at: previous.updated_at } : { intake_id: intakeId }),
        };
        const saved = previous
          ? await artistWorkerRequest<StudioFile>(
              `/api/app/artist-workspace-files/${encodeURIComponent(previous.id)}?intake_id=${encodeURIComponent(intakeId)}`,
              { method: "PATCH", body: JSON.stringify(payload) },
            )
          : await artistWorkerRequest<StudioFile>("/api/app/artist-workspace-files", {
              method: "POST",
              body: JSON.stringify(payload),
            });
        return saved;
      } catch (error) {
        if (uploaded) {
          try {
            await removeStudioFile(uploaded);
          } catch {
            // O material pode ser limpo posteriormente sem esconder o erro original.
          }
        }
        if (error instanceof Error && error.message.includes("não foi concluída")) {
          throw new Error(
            "Não foi possível salvar. Confira sua permissão ou atualize a página se outra pessoa alterou o material.",
          );
        }
        throw error;
      }
    },
    onSuccess: refresh,
  });

  const removeFile = useMutation({
    mutationFn: async (file: StudioFile) => {
      await artistWorkerRequest(
        `/api/app/artist-workspace-files/${encodeURIComponent(file.id)}?intake_id=${encodeURIComponent(intakeId)}&updated_at=${encodeURIComponent(file.updated_at)}`,
        { method: "DELETE" },
      );
      // O objeto R2 antigo é preservado para não quebrar referências históricas.
    },
    onSuccess: refresh,
  });

  const addComment = useMutation({
    mutationFn: async ({ fileId, body }: { fileId: string; body: string }) => {
      const text = studioCommentSchema.parse(body);
      await artistWorkerRequest<StudioComment>("/api/app/artist-workspace-file-comments", {
        method: "POST",
        body: JSON.stringify({ intake_id: intakeId, file_id: fileId, body: text }),
      });
    },
    onSuccess: refresh,
  });

  const saveDecision = useMutation({
    mutationFn: async ({ title, note, id }: { title: string; note: string; id?: string }) => {
      const values = studioDecisionSchema.parse({ title, note });
      if (id) {
        return artistWorkerRequest<StudioDecision>(
          `/api/app/artist-workspace-decisions/${encodeURIComponent(id)}?intake_id=${encodeURIComponent(intakeId)}`,
          { method: "PATCH", body: JSON.stringify(values) },
        );
      }
      return artistWorkerRequest<StudioDecision>("/api/app/artist-workspace-decisions", {
        method: "POST",
        body: JSON.stringify({ ...values, intake_id: intakeId }),
      });
    },
    onSuccess: refresh,
  });

  const removeDecision = useMutation({
    mutationFn: async (id: string) => {
      await artistWorkerRequest(
        `/api/app/artist-workspace-decisions/${encodeURIComponent(id)}?intake_id=${encodeURIComponent(intakeId)}`,
        { method: "DELETE" },
      );
    },
    onSuccess: refresh,
  });

  return { saveFile, removeFile, addComment, saveDecision, removeDecision };
}

export async function studioSignedUrl(file: StudioFile) {
  if (!file.storage_path) throw new Error("Este material não possui um arquivo disponível.");
  const blob = await artistWorkerBlobRequest(
    `/api/app/files/artist-files?key=${encodeURIComponent(file.storage_path)}`,
  );
  return URL.createObjectURL(blob);
}
