import { describe, expect, it } from "vitest";
import {
  contentDateInput,
  contentForm,
  contentInputSchema,
  contentPayload,
  filterContent,
  safeContentUrl,
  type ContentPost,
} from "./content";

const post: ContentPost = {
  id: "post-1",
  intake_id: "artist-1",
  title: "Bastidores do LOUP",
  description: "Sessão de estúdio",
  channel: "instagram",
  status: "review",
  scheduled_for: "2026-11-29T01:30:00Z",
  caption: "Nova música",
  script: "Mostrar sintetizadores",
  hashtags: "#psytrance",
  media_url: null,
  link: null,
  artist_feedback: "Mais contraste",
  approved_at: null,
  created_at: "2026-11-28T14:00:00Z",
  updated_at: "2026-11-28T14:00:00Z",
};
describe("planejamento de conteúdo", () => {
  it("exige título para criar um conteúdo", () => {
    expect(contentInputSchema.safeParse({ ...contentForm(), title: " " }).success).toBe(false);
  });
  it("exige data apenas quando o conteúdo está agendado", () => {
    expect(
      contentInputSchema.safeParse({ ...contentForm(), title: "Teaser", status: "scheduled" })
        .success,
    ).toBe(false);
    expect(
      contentInputSchema.safeParse({ ...contentForm(), title: "Teaser", status: "idea" }).success,
    ).toBe(true);
  });
  it("interpreta o horário de Brasília e preserva a data no calendário", () => {
    expect(contentDateInput("2026-11-29T01:30:00Z")).toBe("2026-11-28T22:30");
    expect(
      contentPayload({ ...contentForm(post), scheduledFor: "2026-11-28T22:30" }).scheduled_for,
    ).toBe("2026-11-29T01:30:00.000Z");
  });
  it("rejeita datas inexistentes", () => {
    expect(
      contentInputSchema.safeParse({ ...contentForm(post), scheduledFor: "2026-02-30T10:00" })
        .success,
    ).toBe(false);
  });
  it("preserva a aprovação e o feedback do artista fora da gravação do gestor", () => {
    const payload = contentPayload(contentForm(post));
    expect(payload).not.toHaveProperty("artist_feedback");
    expect(payload).not.toHaveProperty("approved_at");
    expect(payload).not.toHaveProperty("access_password");
    expect(payload).not.toHaveProperty("access_login");
    expect(payload.caption).toBe("Nova música");
  });
  it("filtra pelo canal, etapa e texto", () => {
    expect(
      filterContent(
        [post, { ...post, id: "post-2", channel: "tiktok" }],
        " loup ",
        "instagram",
        "review",
      ).map((item) => item.id),
    ).toEqual(["post-1"]);
    expect(filterContent([post], "loup", "instagram", "published")).toEqual([]);
  });
  it("bloqueia links executáveis e aceita links de materiais", () => {
    expect(safeContentUrl("javascript:alert(1)")).toBeNull();
    expect(
      contentInputSchema.safeParse({ ...contentForm(post), mediaUrl: "javascript:alert(1)" })
        .success,
    ).toBe(false);
    expect(safeContentUrl("https://example.com/material.png")).toBe(
      "https://example.com/material.png",
    );
  });
});
