import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useWorkspaceAdmin, type WorkspaceForm, type WorkspaceRecord } from "./useWorkspaceAdmin";

const mock = vi.hoisted(() => ({
  calls: [] as { path: string; method: string; body?: BodyInit | null }[],
}));

vi.mock("../lib/workerApi", () => ({
  artistWorkerRequest: vi.fn(async (path: string, init: RequestInit = {}) => {
    mock.calls.push({ path, method: init.method ?? "GET", body: init.body });
    if (path.includes("/api/app/artist-workspace-") && !init.method) return { data: [] };
    if (init.method === "DELETE") return { deleted: true };
    if (path === "/api/app/files/artist-files" && init.method === "POST") {
      return { key: "artist/artist-1/new-file.png" };
    }
    return { id: "created-id", updated_at: "2026-12-10T12:00:00.000Z" };
  }),
  artistWorkerBlobRequest: vi.fn(),
}));

const form: WorkspaceForm = {
  title: "Plano de conteúdo",
  description: "Preparar a campanha",
  due: "2026-12-20",
  status: "pending",
  priority: "medium",
  assignee: "Equipe UNK",
  phase: 1,
  done: false,
  folder: "Artes para redes",
  channel: "instagram",
  caption: "Nova fase chegando",
  script: "Roteiro",
  hashtags: "#unk",
  url: "",
  mediaUrl: "",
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
});

describe("workspace administrativo pelo Worker", () => {
  it("cria tarefas no cadastro do artista no D1", async () => {
    const { result } = renderHook(() => useWorkspaceAdmin("tasks", "artist-1", null), { wrapper });
    await act(async () => {
      await result.current.save.mutateAsync({
        editing: null,
        form,
        file: null,
        rows: [],
      });
    });

    const write = mock.calls.find(
      (call) => call.path === "/api/app/artist-workspace-tasks" && call.method === "POST",
    );
    expect(JSON.parse(write?.body as string)).toMatchObject({
      intake_id: "artist-1",
      title: "Plano de conteúdo",
      status: "pending",
      priority: "medium",
      due_date: "2026-12-20",
    });
  });

  it("usa a versão observada em edição e exclusão de tarefa", async () => {
    const task: WorkspaceRecord = {
      id: "task-1",
      intake_id: "artist-1",
      updated_at: "2026-12-10T11:00:00.000Z",
    };
    const { result } = renderHook(() => useWorkspaceAdmin("tasks", "artist-1", null), { wrapper });
    await act(async () => {
      await result.current.save.mutateAsync({
        editing: task.id,
        form,
        file: null,
        rows: [task],
      });
      await result.current.remove.mutateAsync(task);
    });

    const update = mock.calls.find((call) => call.method === "PATCH");
    const remove = mock.calls.find((call) => call.method === "DELETE");
    expect(update?.path).toBe("/api/app/artist-workspace-tasks/task-1?intake_id=artist-1");
    expect(JSON.parse(update?.body as string).updated_at).toBe(task.updated_at);
    expect(remove?.path).toBe(
      "/api/app/artist-workspace-tasks/task-1?intake_id=artist-1&updated_at=2026-12-10T11%3A00%3A00.000Z",
    );
  });

  it("cria materiais pelo R2 e registra os metadados no Worker", async () => {
    const { result } = renderHook(() => useWorkspaceAdmin("studio", "artist-1", null), { wrapper });
    await act(async () => {
      await result.current.save.mutateAsync({
        editing: null,
        form,
        file: new File(["PNG"], "arte.png", { type: "image/png" }),
        rows: [],
      });
    });

    const upload = mock.calls.find(
      (call) => call.path === "/api/app/files/artist-files" && call.method === "POST",
    );
    expect(upload).toMatchObject({
      path: "/api/app/files/artist-files",
      method: "POST",
    });
    const write = mock.calls.find(
      (call) => call.path === "/api/app/artist-workspace-files" && call.method === "POST",
    );
    const saved = JSON.parse(write?.body as string) as Record<string, unknown>;
    expect(saved).toMatchObject({
      intake_id: "artist-1",
      name: "Plano de conteúdo",
      folder: "Artes para redes",
    });
    expect(saved.storage_path).toMatch(
      /^artist\/artist-1\/studio\/artes-para-redes\/[0-9a-f-]{36}-arte\.png$/,
    );
  });

  it("endereça a agenda administrativa pelo cadastro do artista", async () => {
    const { result } = renderHook(() => useWorkspaceAdmin("agenda", "artist-1", "artist-user-1"), {
      wrapper,
    });
    await act(async () => {
      await result.current.save.mutateAsync({
        editing: null,
        form,
        file: null,
        rows: [],
      });
    });

    const write = mock.calls.find(
      (call) =>
        call.path === "/api/app/artist-workspace-agenda?intake_id=artist-1" &&
        call.method === "POST",
    );
    expect(JSON.parse(write?.body as string)).toMatchObject({
      intake_id: "artist-1",
      title: "Plano de conteúdo",
      date: "2026-12-20T12:00:00-03:00",
      category: "meeting",
    });
  });
});
