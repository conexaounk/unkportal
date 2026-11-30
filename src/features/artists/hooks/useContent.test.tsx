import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { contentQuery, useContentActions } from "./useContent";
import { contentForm, type ContentPost } from "../lib/content";

const mock = vi.hoisted(() => ({
  writes: [] as { operation: string; table: string; row: unknown }[],
  filters: [] as [string, unknown][],
  selects: [] as string[],
  signedIn: true,
  denied: false,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getUser: async () => ({
        data: { user: mock.signedIn ? { id: "admin-1" } : null },
        error: null,
      }),
    },
    from: (table: string) => {
      const builder = {
        insert: (row: unknown) => {
          mock.writes.push({ operation: "insert", table, row });
          return builder;
        },
        update: (row: unknown) => {
          mock.writes.push({ operation: "update", table, row });
          return builder;
        },
        delete: () => {
          mock.writes.push({ operation: "delete", table, row: null });
          return builder;
        },
        eq: (key: string, value: unknown) => {
          mock.filters.push([key, value]);
          return builder;
        },
        select: (columns: string) => {
          mock.selects.push(columns);
          return builder;
        },
        order: async () => ({ data: [], error: null }),
        single: async () =>
          mock.denied
            ? { data: null, error: { message: "denied" } }
            : { data: { id: "post-1" }, error: null },
      };
      return builder;
    },
  },
}));
const previous: ContentPost = {
  id: "post-1",
  intake_id: "artist-1",
  title: "Teaser",
  description: null,
  channel: "instagram",
  status: "review",
  scheduled_for: null,
  caption: "Legenda",
  script: null,
  hashtags: null,
  media_url: null,
  link: null,
  artist_feedback: "Aumentar contraste",
  approved_at: "2026-11-28T12:00:00Z",
  created_at: "2026-11-28T12:00:00Z",
  updated_at: "2026-11-28T12:00:00Z",
};
function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        })
      }
    >
      {children}
    </QueryClientProvider>
  );
}
beforeEach(() => {
  mock.writes.length = 0;
  mock.filters.length = 0;
  mock.selects.length = 0;
  mock.signedIn = true;
  mock.denied = false;
});

describe("gravação de conteúdo pelo gestor", () => {
  it("cria um conteúdo no espaço do artista com horário de Brasília", async () => {
    const { result } = renderHook(() => useContentActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.save.mutateAsync({
        input: { ...contentForm(previous), status: "scheduled", scheduledFor: "2026-11-28T19:00" },
      });
    });
    expect(mock.writes[0]).toMatchObject({
      operation: "insert",
      table: "artist_workspace_posts",
      row: {
        intake_id: "artist-1",
        title: "Teaser",
        caption: "Legenda",
        status: "scheduled",
        scheduled_for: "2026-11-28T22:00:00.000Z",
      },
    });
    expect(mock.writes[0]?.row).not.toHaveProperty("artist_feedback");
    expect(mock.writes[0]?.row).not.toHaveProperty("approved_at");
  });
  it("edita somente o artista atual e protege alterações concorrentes", async () => {
    const { result } = renderHook(() => useContentActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.save.mutateAsync({
        input: { ...contentForm(previous), caption: "Nova legenda" },
        previous,
      });
    });
    expect(mock.writes[0]).toMatchObject({ operation: "update", row: { caption: "Nova legenda" } });
    expect(mock.filters).toEqual([
      ["id", "post-1"],
      ["intake_id", "artist-1"],
      ["updated_at", previous.updated_at],
    ]);
  });
  it("exclui apenas o conteúdo selecionado do artista atual", async () => {
    const { result } = renderHook(() => useContentActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.remove.mutateAsync(previous);
    });
    expect(mock.writes).toEqual([
      { operation: "delete", table: "artist_workspace_posts", row: null },
    ]);
    expect(mock.filters).toContainEqual(["id", "post-1"]);
    expect(mock.filters).toContainEqual(["intake_id", "artist-1"]);
  });
  it("não grava sem sessão válida", async () => {
    mock.signedIn = false;
    const { result } = renderHook(() => useContentActions("artist-1"), { wrapper });
    await act(async () => {
      await expect(
        result.current.save.mutateAsync({ input: contentForm(previous) }),
      ).rejects.toThrow();
    });
    expect(mock.writes).toEqual([]);
  });
  it("não apresenta sucesso quando a gravação é negada", async () => {
    mock.denied = true;
    const { result } = renderHook(() => useContentActions("artist-1"), { wrapper });
    await act(async () => {
      await expect(
        result.current.save.mutateAsync({ input: contentForm(previous) }),
      ).rejects.toThrow();
    });
  });
  it("carrega os conteúdos sem buscar senhas ou logins sociais", async () => {
    await contentQuery("artist-1").queryFn?.({} as never);
    expect(mock.selects[0]?.split(",")).toContain("artist_feedback");
    expect(mock.selects[0]?.split(",")).not.toContain("access_password");
    expect(mock.selects[0]?.split(",")).not.toContain("access_login");
    expect(mock.filters).toEqual([["intake_id", "artist-1"]]);
  });
});
