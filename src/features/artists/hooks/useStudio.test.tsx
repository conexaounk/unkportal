import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { studioQuery, useStudioActions } from "./useStudio";
import type { StudioDecision, StudioFile } from "../lib/studio";

const mock = vi.hoisted(() => ({
  calls: [] as { path: string; method: string; body?: BodyInit | null }[],
  failWrite: false,
}));

const previous: StudioFile = {
  id: "file-1",
  intake_id: "artist-1",
  name: "Logo",
  folder: "Logos",
  size: 100,
  type: "image/png",
  storage_path: "artist/artist-1/old.png",
  version: 2,
  approval: "approved",
  created_by: "admin-1",
  created_at: "2026-11-28T14:00:00Z",
  updated_at: "2026-11-28T14:00:00Z",
};

const previousDecision: StudioDecision = {
  id: "decision-1",
  intake_id: "artist-1",
  title: "Paleta",
  note: "Contraste alto",
  created_at: "2026-11-28T14:00:00Z",
  updated_at: "2026-11-28T14:00:00Z",
};

vi.mock("../lib/workerApi", () => ({
  artistWorkerRequest: vi.fn(async (path: string, init: RequestInit = {}) => {
    mock.calls.push({ path, method: init.method ?? "GET", body: init.body });
    if (path.startsWith("/api/app/files/artist-files") && init.method === "POST") {
      const form = init.body as FormData;
      return { key: form.get("key"), bucket: "artist-files", size: 3 };
    }
    if (mock.failWrite && init.method !== "DELETE") {
      throw new Error("A solicitação não foi concluída.");
    }
    if (path.includes("artist-workspace-files?") || path.includes("artist-workspace-decisions?")) {
      return { data: path.includes("files") ? [previous] : [] };
    }
    if (path.includes("file-comments?")) return { data: [] };
    if (init.method === "DELETE") return { deleted: true };
    return previous;
  }),
  artistWorkerBlobRequest: vi.fn(),
}));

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
  mock.failWrite = false;
});

describe("gravações do Creative Studio", () => {
  it("envia uma nova versão ao R2 e registra o material no Worker", async () => {
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.saveFile.mutateAsync({
        name: "Logo novo",
        folder: "Logos",
        file: new File(["PNG"], "logo.png", { type: "image/png" }),
        previous,
      });
    });
    expect(mock.calls[0]).toMatchObject({
      path: "/api/app/files/artist-files",
      method: "POST",
    });
    const body = mock.calls[1]?.body as string;
    expect(mock.calls[1]).toMatchObject({
      path: "/api/app/artist-workspace-files/file-1?intake_id=artist-1",
      method: "PATCH",
    });
    const saved = JSON.parse(body) as Record<string, string>;
    expect(saved).toMatchObject({
      name: "Logo novo",
      folder: "Logos",
      updated_at: previous.updated_at,
    });
    expect(saved.storage_path).toMatch(/^artist\/artist-1\/studio\/logos\/[^/]+-logo\.png$/);
  });

  it("renomeia sem enviar nova versão", async () => {
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.saveFile.mutateAsync({
        name: "Logo final",
        folder: "Logos",
        file: null,
        previous,
      });
    });
    expect(mock.calls).toHaveLength(1);
    expect(mock.calls[0]).toMatchObject({ method: "PATCH" });
    expect(JSON.parse(mock.calls[0]?.body as string)).toEqual({
      name: "Logo final",
      folder: "Logos",
      updated_at: previous.updated_at,
    });
  });

  it("remove upload órfão quando o registro D1 falha", async () => {
    mock.failWrite = true;
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await expect(
        result.current.saveFile.mutateAsync({
          name: "Logo",
          folder: "Logos",
          file: new File(["PNG"], "logo.png"),
        }),
      ).rejects.toThrow();
    });
    expect(mock.calls.at(-1)).toMatchObject({
      path: expect.stringContaining("/api/app/files/artist-files?key="),
      method: "DELETE",
    });
  });

  it("grava comentário sem aceitar identidade enviada pelo navegador", async () => {
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.addComment.mutateAsync({
        fileId: "file-1",
        body: "  Ajustar contraste  ",
      });
    });
    expect(mock.calls[0]).toMatchObject({
      path: "/api/app/artist-workspace-file-comments",
      method: "POST",
    });
    expect(JSON.parse(mock.calls[0]?.body as string)).toEqual({
      intake_id: "artist-1",
      file_id: "file-1",
      body: "Ajustar contraste",
    });
  });

  it("grava e exclui decisões no intake correto", async () => {
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.saveDecision.mutateAsync({
        title: "Paleta",
        note: "Usar contraste alto",
      });
      await result.current.removeDecision.mutateAsync("decision-1");
    });
    expect(mock.calls[0]).toMatchObject({
      path: "/api/app/artist-workspace-decisions",
      method: "POST",
    });
    expect(JSON.parse(mock.calls[0]?.body as string)).toEqual({
      title: "Paleta",
      note: "Usar contraste alto",
      intake_id: "artist-1",
    });
    expect(mock.calls[1]).toMatchObject({
      path: "/api/app/artist-workspace-decisions/decision-1?intake_id=artist-1",
      method: "DELETE",
    });
  });

  it("envia a versão observada ao editar uma decisão", async () => {
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.saveDecision.mutateAsync({
        title: "Paleta revisada",
        note: "Manter contraste alto",
        previous: previousDecision,
      });
    });
    expect(mock.calls[0]).toMatchObject({
      path: "/api/app/artist-workspace-decisions/decision-1?intake_id=artist-1",
      method: "PATCH",
    });
    expect(JSON.parse(mock.calls[0]?.body as string)).toEqual({
      title: "Paleta revisada",
      note: "Manter contraste alto",
      updated_at: previousDecision.updated_at,
    });
  });

  it("carrega arquivos, decisões e comentários pelo Worker", async () => {
    await studioQuery("artist-1").queryFn?.({} as never);
    expect(mock.calls[0]?.path).toContain("artist-workspace-files?intake_id=artist-1");
    expect(mock.calls[1]?.path).toContain("artist-workspace-decisions?intake_id=artist-1");
  });
});
