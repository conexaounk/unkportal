import { describe, expect, it } from "vitest";
import {
  filterStudioFiles,
  studioCommentSchema,
  studioDecisionSchema,
  artistStoragePath,
  studioStoragePath,
  validateStudioFile,
  type StudioFile,
} from "./studio";

const file: StudioFile = {
  id: "file-1",
  intake_id: "artist-1",
  name: "Logo LOUP",
  folder: "Logos",
  size: 2048,
  type: "image/png",
  storage_path: "artist/artist-1/logo.png",
  version: 2,
  approval: "pending",
  created_by: "admin-1",
  created_at: "2026-11-28T14:00:00Z",
  updated_at: "2026-11-28T14:00:00Z",
};
describe("Creative Studio", () => {
  it("filtra materiais por pasta e nome sem diferenciar maiúsculas", () => {
    expect(
      filterStudioFiles([file, { ...file, id: "file-2", folder: "Capas" }], " loup ", "Logos").map(
        (item) => item.id,
      ),
    ).toEqual(["file-1"]);
  });
  it("aceita 20 MB e rejeita arquivos maiores ou vazios", () => {
    expect(() => validateStudioFile({ size: 20 * 1024 * 1024 })).not.toThrow();
    expect(() => validateStudioFile({ size: 20 * 1024 * 1024 + 1 })).toThrow();
    expect(() => validateStudioFile({ size: 0 })).toThrow();
  });
  it("mantém o caminho dentro da pasta do artista", () => {
    const path = studioStoragePath("artist-1", "Logos", "../../Logo Loup.png", "version-id");
    expect(path).toBe("artist/artist-1/studio/logos/version-id-.-.-Logo-Loup.png");
    expect(path).not.toContain("..");
  });
  it("permite organizar outras áreas do artista sem compartilhar pastas", () => {
    expect(artistStoragePath("artist-1", "social", "Instagram", "post.png", "file-id")).toBe(
      "artist/artist-1/social/instagram/file-id-post.png",
    );
    expect(artistStoragePath("artist-1", "marketing", "Campanhas", "ideia.txt", "file-id")).toBe(
      "artist/artist-1/marketing/campanhas/file-id-ideia.txt",
    );
  });
  it("não permite comentários vazios", () => {
    expect(studioCommentSchema.safeParse(" \n ").success).toBe(false);
    expect(studioCommentSchema.parse("  Ajustar contraste  ")).toBe("Ajustar contraste");
  });
  it("exige título e orientação para registrar decisões criativas", () => {
    expect(studioDecisionSchema.safeParse({ title: "Logo", note: " " }).success).toBe(false);
    expect(
      studioDecisionSchema.safeParse({ title: " ", note: "Usar símbolo abstrato" }).success,
    ).toBe(false);
    expect(
      studioDecisionSchema.parse({ title: " Logo ", note: " Usar símbolo abstrato " }),
    ).toEqual({ title: "Logo", note: "Usar símbolo abstrato" });
  });
});
