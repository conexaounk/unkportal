import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  studioCommentSchema,
  studioDecisionSchema,
  studioFileSchema,
  studioStoragePath,
  validateStudioFile,
  type StudioFile,
} from "../lib/studio";

export const studioQuery = (intakeId: string) =>
  queryOptions({
    queryKey: ["artist", intakeId, "studio"],
    queryFn: async () => {
      const [files, decisions] = await Promise.all([
        supabase
          .from("artist_workspace_files")
          .select("*")
          .eq("intake_id", intakeId)
          .order("updated_at", { ascending: false }),
        supabase
          .from("artist_workspace_decisions")
          .select("*")
          .eq("intake_id", intakeId)
          .order("created_at", { ascending: false }),
      ]);
      if (files.error || decisions.error)
        throw new Error("Não foi possível carregar o Creative Studio. Tente novamente.");
      return { files: files.data ?? [], decisions: decisions.data ?? [] };
    },
  });

export const studioCommentsQuery = (intakeId: string, fileId: string) =>
  queryOptions({
    queryKey: ["artist", intakeId, "studio", "comments", fileId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("artist_workspace_file_comments")
        .select("*, artist_workspace_files!inner(intake_id)")
        .eq("file_id", fileId)
        .eq("artist_workspace_files.intake_id", intakeId)
        .order("created_at", { ascending: true });
      if (error) throw new Error("Não foi possível carregar os comentários.");
      return data ?? [];
    },
  });

async function currentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Sua sessão expirou. Entre novamente para salvar.");
  return data.user;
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
      const user = await currentUser();
      let path: string | null = null;
      if (file) {
        path = studioStoragePath(intakeId, file.name, crypto.randomUUID());
        const { error } = await supabase.storage.from("studio-files").upload(path, file);
        if (error) throw new Error(`Não foi possível enviar o arquivo: ${error.message}`);
      }
      const row = {
        ...values,
        ...(file
          ? {
              storage_path: path,
              size: file.size,
              type: file.type,
              version: (previous?.version ?? 0) + 1,
              approval: "pending",
            }
          : {}),
      };
      const request = previous
        ? supabase
            .from("artist_workspace_files")
            .update({ ...row, updated_at: new Date().toISOString() })
            .eq("id", previous.id)
            .eq("intake_id", intakeId)
            .eq("updated_at", previous.updated_at)
        : supabase
            .from("artist_workspace_files")
            .insert({ ...row, intake_id: intakeId, created_by: user.id });
      const { data, error } = await request.select("id").single();
      if (error || !data) {
        if (path) await supabase.storage.from("studio-files").remove([path]);
        throw new Error(
          "Não foi possível salvar. Confira sua permissão ou atualize a página se outra pessoa alterou o material.",
        );
      }
      return data;
    },
    onSuccess: refresh,
  });
  const removeFile = useMutation({
    mutationFn: async (file: StudioFile) => {
      await currentUser();
      const { data, error } = await supabase
        .from("artist_workspace_files")
        .delete()
        .eq("id", file.id)
        .eq("intake_id", intakeId)
        .eq("updated_at", file.updated_at)
        .select("id")
        .single();
      if (error || !data)
        throw new Error(
          "Não foi possível excluir o material. Atualize a página e tente novamente.",
        );
      // Preserve stored objects: other portal references may still use them.
    },
    onSuccess: refresh,
  });
  const addComment = useMutation({
    mutationFn: async ({ fileId, body }: { fileId: string; body: string }) => {
      const text = studioCommentSchema.parse(body);
      const user = await currentUser();
      const { data: file, error: fileError } = await supabase
        .from("artist_workspace_files")
        .select("id")
        .eq("id", fileId)
        .eq("intake_id", intakeId)
        .single();
      if (fileError || !file) throw new Error("Material não encontrado.");
      // Use the real account identity; never submit a comment as the artist.
      const authorName =
        typeof user.user_metadata["full_name"] === "string"
          ? user.user_metadata["full_name"]
          : "Gestor UNK";
      const { data, error } = await supabase
        .from("artist_workspace_file_comments")
        .insert({ file_id: fileId, body: text, author_id: user.id, author_name: authorName })
        .select("id")
        .single();
      if (error || !data) throw new Error("Não foi possível salvar o comentário.");
    },
    onSuccess: refresh,
  });
  const saveDecision = useMutation({
    mutationFn: async ({ title, note, id }: { title: string; note: string; id?: string }) => {
      const values = studioDecisionSchema.parse({ title, note });
      await currentUser();
      const request = id
        ? supabase
            .from("artist_workspace_decisions")
            .update({ ...values, updated_at: new Date().toISOString() })
            .eq("id", id)
            .eq("intake_id", intakeId)
        : supabase.from("artist_workspace_decisions").insert({ ...values, intake_id: intakeId });
      const { data, error } = await request.select("id").single();
      if (error || !data) throw new Error("Não foi possível salvar a decisão criativa.");
    },
    onSuccess: refresh,
  });
  const removeDecision = useMutation({
    mutationFn: async (id: string) => {
      await currentUser();
      const { data, error } = await supabase
        .from("artist_workspace_decisions")
        .delete()
        .eq("id", id)
        .eq("intake_id", intakeId)
        .select("id")
        .single();
      if (error || !data) throw new Error("Não foi possível excluir a decisão.");
    },
    onSuccess: refresh,
  });
  return { saveFile, removeFile, addComment, saveDecision, removeDecision };
}

export async function studioSignedUrl(file: StudioFile) {
  if (!file.storage_path) throw new Error("Este material não possui um arquivo disponível.");
  const { data, error } = await supabase.storage
    .from("studio-files")
    .createSignedUrl(file.storage_path, 300);
  if (error || !data) throw new Error("Não foi possível abrir o arquivo.");
  return data.signedUrl;
}
