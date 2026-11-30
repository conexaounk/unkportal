import { describe, expect, it, vi } from "vitest";
import { createArtistServiceRequest, publicArtistProposal } from "./proposals";
import { saveArtistDossier } from "./dossiers";
import { emptyDossier } from "../lib/artist-program";
import type { ArtistWorkerEnv, D1Database, D1Result, D1Statement } from "./types";

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: {
      getClaims: async () => ({ data: { claims: { sub: "admin-id" } }, error: null }),
    },
  }),
}));

function createEnv(options: { proposalStatus?: string; batchChanges?: number } = {}) {
  const calls: string[] = [];
  const writes: string[] = [];
  let proposalStatus = options.proposalStatus ?? "Rascunho";
  const intake = {
    id: "00000000-0000-4000-8000-000000000001",
    nome_artista: "Artista",
    genero: "Música",
    situacao: "in_progress",
    usuario_artista_id: null,
    respostas: "{}",
    nome_logo: null,
  };
  const database = {
    prepare(query: string) {
      let parameters: (string | number | null)[] = [];
      const statement: D1Statement = {
        bind(...values) {
          parameters = values;
          return statement;
        },
        async first<T>() {
          calls.push(query);
          if (query.includes("FROM administradores_cadastros_artistas")) {
            return { permitted: 1 } as T;
          }
          if (query.includes("FROM cadastros_artistas")) return intake as T;
          if (query.includes("FROM propostas_servico_artistico")) {
            return {
              id: "00000000-0000-4000-8000-000000000002",
              solicitacao_id: "00000000-0000-4000-8000-000000000003",
              situacao: proposalStatus,
              valido_ate: null,
            } as T;
          }
          return null;
        },
        async all<T>() {
          return { results: [], success: true } as D1Result<T>;
        },
        async run() {
          writes.push(query);
          if (query.includes("UPDATE propostas_servico_artistico")) proposalStatus = "Aceita";
          return { results: [], success: true, meta: { changes: 1 } };
        },
      };
      return statement;
    },
    async batch<T = unknown>(statements: D1Statement[]) {
      const results: D1Result<unknown>[] = [];
      for (const [index, statement] of statements.entries()) {
        const result = await statement.run();
        results.push(
          index === 0 && options.batchChanges !== undefined
            ? { ...result, meta: { ...result.meta, changes: options.batchChanges } }
            : result,
        );
      }
      return results as D1Result<T>[];
    },
  } satisfies D1Database;
  const bucket = {
    async get() {
      return null;
    },
    async put() {
      return undefined;
    },
  };
  const env = {
    DB: database,
    ARTIST_FILES: bucket,
    DJ_PRESSKIT: bucket,
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "test-key",
  } satisfies ArtistWorkerEnv;
  return { env, calls, writes };
}

function adminRequest(body: unknown): Request {
  return new Request("https://example.test/api", {
    method: "POST",
    headers: {
      authorization: "Bearer header.payload.signature",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("artist RPC Worker endpoints", () => {
  it("requires a completed intake before creating the service request", async () => {
    const { env, writes } = createEnv();
    const response = await createArtistServiceRequest(
      adminRequest({}),
      env,
      "00000000-0000-4000-8000-000000000001",
    );

    expect(response.status).toBe(409);
    expect(writes).toHaveLength(0);
  });

  it("rejects publishing a dossier without its required fields", async () => {
    const { env, calls, writes } = createEnv();
    const response = await saveArtistDossier(
      adminRequest({ document: {}, publish: true, expectedRevision: 0 }),
      env,
      "00000000-0000-4000-8000-000000000001",
    );

    expect(response.status).toBe(400);
    expect(calls).toHaveLength(1);
    expect(writes).toHaveLength(0);
  });

  it("rejects a dossier save when its expected revision is stale", async () => {
    const { env, writes } = createEnv({ batchChanges: 0 });
    const response = await saveArtistDossier(
      adminRequest({
        document: emptyDossier("Artista"),
        publish: false,
        expectedRevision: 0,
      }),
      env,
      "00000000-0000-4000-8000-000000000001",
    );

    expect(response.status).toBe(409);
    expect(writes).toHaveLength(2);
  });

  it("does not create a dossier when a nonzero revision is expected", async () => {
    const { env, writes } = createEnv({ batchChanges: 0 });
    const response = await saveArtistDossier(
      adminRequest({
        document: emptyDossier("Artista"),
        publish: false,
        expectedRevision: 3,
      }),
      env,
      "00000000-0000-4000-8000-000000000001",
    );

    expect(response.status).toBe(409);
    expect(writes[0]).toContain("UPDATE dossies_artistas_unk");
  });

  it("requires the artist's name before accepting a proposal", async () => {
    const { env, calls, writes } = createEnv();
    const response = await publicArtistProposal(
      adminRequest({
        action: "respond",
        token: "00000000-0000-4000-8000-000000000004",
        decision: "Aceita",
      }),
      env,
    );

    expect(response.status).toBe(400);
    expect(calls).toHaveLength(0);
    expect(writes).toHaveLength(0);
  });

  it("does not allow a draft proposal to be answered", async () => {
    const { env, calls, writes } = createEnv();
    const response = await publicArtistProposal(
      adminRequest({
        action: "respond",
        token: "00000000-0000-4000-8000-000000000004",
        decision: "Recusada",
      }),
      env,
    );

    expect(response.status).toBe(409);
    expect(calls).toHaveLength(1);
    expect(writes).toHaveLength(0);
  });

  it("records an accepted proposal and queues admin notifications", async () => {
    const { env, writes } = createEnv({ proposalStatus: "Enviada" });
    const response = await publicArtistProposal(
      adminRequest({
        action: "respond",
        token: "00000000-0000-4000-8000-000000000004",
        decision: "Aceita",
        name: "Nome do artista",
        comment: "De acordo.",
      }),
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "Aceita" });
    expect(writes).toHaveLength(2);
    expect(writes[1]).toContain("WHERE changes() = 1");
  });
});
