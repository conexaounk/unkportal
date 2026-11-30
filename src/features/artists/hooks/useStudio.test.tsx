import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useStudioActions } from "./useStudio";
import type { StudioFile } from "../lib/studio";

const mock = vi.hoisted(() => ({
  writes: [] as { table: string; operation: string; row: unknown }[],
  filters: [] as [string, unknown][],
  failWrite: false,
  upload: vi.fn(),
  remove: vi.fn(),
  getUser: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: mock.getUser },
    storage: { from: () => ({ upload: mock.upload, remove: mock.remove }) },
    from: (table: string) => {
      let writing = false;
      const builder = {
        insert: (row: unknown) => {
          writing = true;
          mock.writes.push({ table, operation: "insert", row });
          return builder;
        },
        update: (row: unknown) => {
          writing = true;
          mock.writes.push({ table, operation: "update", row });
          return builder;
        },
        delete: () => {
          writing = true;
          mock.writes.push({ table, operation: "delete", row: null });
          return builder;
        },
        eq: (key: string, value: unknown) => {
          mock.filters.push([key, value]);
          return builder;
        },
        select: () => builder,
        single: async () =>
          writing && mock.failWrite
            ? { data: null, error: { message: "denied" } }
            : { data: { id: "saved-1" }, error: null },
      };
      return builder;
    },
  },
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
const previous: StudioFile = {
  id: "file-1",
  intake_id: "artist-1",
  name: "Logo",
  folder: "Logos",
  size: 100,
  type: "image/png",
  storage_path: "old.png",
  version: 2,
  approval: "approved",
  created_by: "admin-1",
  created_at: "2026-11-28T14:00:00Z",
  updated_at: "2026-11-28T14:00:00Z",
};

beforeEach(() => {
  mock.writes.length = 0;
  mock.filters.length = 0;
  mock.failWrite = false;
  mock.upload.mockReset().mockResolvedValue({ error: null });
  mock.remove.mockReset().mockResolvedValue({ error: null });
  mock.getUser.mockReset().mockResolvedValue({
    data: { user: { id: "admin-1", user_metadata: { full_name: "Gestor" } } },
    error: null,
  });
});

describe("gravações do Creative Studio", () => {
  it("envia uma nova versão e reinicia revisão apenas ao substituir o arquivo", async () => {
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.saveFile.mutateAsync({
        name: "Logo novo",
        folder: "Logos",
        file: new File(["PNG"], "logo.png", { type: "image/png" }),
        previous,
      });
    });
    expect(mock.writes[0]).toMatchObject({
      table: "artist_workspace_files",
      operation: "update",
      row: { name: "Logo novo", version: 3, approval: "pending", type: "image/png", size: 3 },
    });
    expect(mock.filters).toContainEqual(["intake_id", "artist-1"]);
    expect(mock.filters).toContainEqual(["updated_at", previous.updated_at]);
    expect(mock.remove).not.toHaveBeenCalled();
  });
  it("renomeia sem alterar aprovação, versão ou arquivo", async () => {
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.saveFile.mutateAsync({
        name: "Logo final",
        folder: "Logos",
        file: null,
        previous,
      });
    });
    expect(mock.writes[0]?.row).toMatchObject({ name: "Logo final", folder: "Logos" });
    expect(mock.writes[0]?.row).not.toHaveProperty("approval");
    expect(mock.writes[0]?.row).not.toHaveProperty("version");
    expect(mock.upload).not.toHaveBeenCalled();
  });
  it("remove upload órfão quando a gravação não é autorizada", async () => {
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
    expect(mock.upload).toHaveBeenCalledOnce();
    expect(mock.remove).toHaveBeenCalledWith([mock.upload.mock.calls[0]?.[0]]);
  });
  it("grava comentário com a identidade do gestor real no arquivo do artista", async () => {
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.addComment.mutateAsync({
        fileId: "file-1",
        body: "  Ajustar contraste  ",
      });
    });
    expect(mock.writes[0]).toEqual({
      table: "artist_workspace_file_comments",
      operation: "insert",
      row: {
        file_id: "file-1",
        body: "Ajustar contraste",
        author_id: "admin-1",
        author_name: "Gestor",
      },
    });
    expect(mock.filters).toContainEqual(["intake_id", "artist-1"]);
  });
  it("grava a decisão apenas nas estruturas criativas existentes", async () => {
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await result.current.saveDecision.mutateAsync({
        title: "Paleta",
        note: "Usar contraste alto",
      });
    });
    expect(mock.writes).toEqual([
      {
        table: "artist_workspace_decisions",
        operation: "insert",
        row: { title: "Paleta", note: "Usar contraste alto", intake_id: "artist-1" },
      },
    ]);
  });
  it("não grava sem uma sessão válida", async () => {
    mock.getUser.mockResolvedValue({ data: { user: null }, error: null });
    const { result } = renderHook(() => useStudioActions("artist-1"), { wrapper });
    await act(async () => {
      await expect(
        result.current.saveDecision.mutateAsync({ title: "Paleta", note: "Contraste alto" }),
      ).rejects.toThrow();
    });
    expect(mock.writes).toEqual([]);
  });
});
