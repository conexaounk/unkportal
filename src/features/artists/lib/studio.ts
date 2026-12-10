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
export const artistStorageAreas = ["studio", "social", "marketing"] as const;
export type ArtistStorageArea = (typeof artistStorageAreas)[number];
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
function storageSegment(value: string) {
  const segment = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!segment) throw new Error("O caminho do arquivo contém uma categoria inválida.");
  return segment;
}
function storageFileName(value: string) {
  return (
    value
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/\.{2,}/g, ".")
      .replace(/^-+|-+$/g, "") || "arquivo"
  );
}
export function artistStoragePath(
  intakeId: string,
  area: ArtistStorageArea,
  category: string,
  name: string,
  id: string,
) {
  if (!artistStorageAreas.includes(area)) throw new Error("Área de armazenamento inválida.");
  return `artist/${intakeId}/${area}/${storageSegment(category)}/${id}-${storageFileName(name)}`;
}
export function studioStoragePath(intakeId: string, folder: string, name: string, id: string) {
  return artistStoragePath(intakeId, "studio", folder, name, id);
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
