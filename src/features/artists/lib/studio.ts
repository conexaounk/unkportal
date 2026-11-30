import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export type StudioFile = Database["public"]["Tables"]["artist_workspace_files"]["Row"];
export type StudioComment = Database["public"]["Tables"]["artist_workspace_file_comments"]["Row"];
export type StudioDecision = Database["public"]["Tables"]["artist_workspace_decisions"]["Row"];
export const studioFolders = [
  "Identidade visual",
  "Logos",
  "Fotografias",
  "Presskit",
  "Capas",
  "Artes para redes",
  "Vídeos",
  "Documentos",
  "Aprovados",
] as const;
export const studioFileSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do material."),
  folder: z.string().trim().min(1, "Informe a pasta."),
});
export const studioDecisionSchema = z.object({
  title: z.string().trim().min(1, "Informe o título da decisão."),
  note: z.string().trim().min(1, "Descreva a decisão criativa."),
});
export const studioCommentSchema = z.string().trim().min(1, "Escreva um comentário.");
export const MAX_STUDIO_FILE_BYTES = 20 * 1024 * 1024;
export function validateStudioFile(file: Pick<File, "size">) {
  if (file.size === 0) throw new Error("O arquivo está vazio.");
  if (file.size > MAX_STUDIO_FILE_BYTES) throw new Error("O limite por arquivo é 20 MB.");
}
export function studioStoragePath(intakeId: string, name: string, id: string) {
  return `artist/${intakeId}/${id}-${name.replace(/[^\w.-]/g, "-")}`;
}
export function filterStudioFiles(files: StudioFile[], search: string, folder: string) {
  const term = search.trim().toLocaleLowerCase("pt-BR");
  return files.filter(
    (file) =>
      (!folder || file.folder === folder) && file.name.toLocaleLowerCase("pt-BR").includes(term),
  );
}
export function studioSize(size: number) {
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.ceil(size / 1024)} KB`;
}
export function approvalLabel(value: string) {
  return (
    (
      {
        pending: "Em revisão",
        approved: "Aprovado",
        rejected: "Ajustes solicitados",
        changes_requested: "Ajustes solicitados",
      } as Record<string, string>
    )[value] ?? value
  );
}
