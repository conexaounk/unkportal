import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { contentQuery, useContentActions } from "./useContent";
import { contentForm, type ContentPost } from "../lib/content";

const mock = vi.hoisted(() => ({
  calls: [] as { path: string; method: string; body?: string }[],
  denied: false,
}));

vi.mock("../lib/workerApi", () => ({
  artistWorkerRequest: vi.fn(async (path: string, init: RequestInit = {}) => {
    mock.calls.push({ path, method: init.method ?? "GET", body: init.body as string | undefined });
    if (mock.denied) throw new Error("Acesso negado.");
    if (init.method === "DELETE") return { deleted: true };
    if (path.includes("?intake_id=") && !init.method) return { data: [previous] };
    return previous;
  }),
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
  mock.calls.length = 0;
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
    expect(mock.calls[0]).toMatchObject({
      method: "POST",
      path: "/api/app/artist-workspace-posts",
    });
    expect(JSON.parse(mock.calls[0]?.body ?? "{}")).toMatchObject({
      intake_id: "artist-1",
      title: "Teaser",
      caption: "Legenda",
      status: "scheduled",
      scheduled_for: "2026-11-28T22:00:00.000Z",
    });
  });

  it("edita somente o artista atual e envia a versão observada", async () => {
    const { result } = renderHook(() => useContentActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.save.mutateAsync({
        input: { ...contentForm(previous), caption: "Nova legenda" },
        previous,
      });
    });
    expect(mock.calls[0]).toMatchObject({
      method: "PATCH",
      path: "/api/app/artist-workspace-posts/post-1?intake_id=artist-1",
    });
    expect(JSON.parse(mock.calls[0]?.body ?? "")).toMatchObject({
      caption: "Nova legenda",
      updated_at: previous.updated_at,
    });
  });

  it("exclui apenas o conteúdo selecionado e sua versão atual", async () => {
    const { result } = renderHook(() => useContentActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.remove.mutateAsync(previous);
    });
    expect(mock.calls).toEqual([
      {
        method: "DELETE",
        path: "/api/app/artist-workspace-posts/post-1?intake_id=artist-1&updated_at=2026-11-28T12%3A00%3A00Z",
      },
    ]);
  });

  it("carrega os conteúdos pelo Worker sem buscar credenciais sociais", async () => {
    await contentQuery("artist-1").queryFn?.({} as never);
    expect(mock.calls[0]).toEqual({
      method: "GET",
      path: "/api/app/artist-workspace-posts?intake_id=artist-1&order=created_at&direction=desc",
    });
  });

  it("propaga a negativa do Worker sem apresentar sucesso", async () => {
    mock.denied = true;
    const { result } = renderHook(() => useContentActions("artist-1"), { wrapper });
    await act(async () => {
      await expect(
        result.current.save.mutateAsync({ input: contentForm(previous) }),
      ).rejects.toThrow("Acesso negado");
    });
  });
});
