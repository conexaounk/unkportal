import { describe, expect, it } from "vitest";
import { publicArtistIntake } from "./worker";
import type { ArtistWorkerEnv, D1Database, D1Result, D1Statement } from "./types";

function createEnv() {
  const writes: unknown[][] = [];
  const intake = {
    id: "00000000-0000-4000-8000-000000000001",
    nome_artista: "Artista",
    genero: "Música",
    situacao: "draft",
    criado_em: "2026-01-01T00:00:00.000Z",
    enviado_em: null,
    usuario_artista_id: null,
    caminho_logo: null,
    area_liberada_em: null,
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
          if (query.includes("WHERE hash_token = ?")) return intake as T;
          return null;
        },
        async all<T>() {
          return { results: [], success: true } as D1Result<T>;
        },
        async run() {
          writes.push(parameters);
          return { results: [], success: true, meta: { changes: 1 } };
        },
      };
      return statement;
    },
    async batch<T = unknown>(statements: D1Statement[]) {
      const results: D1Result<unknown>[] = [];
      for (const statement of statements) results.push(await statement.run());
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
  } satisfies ArtistWorkerEnv;
  return { env, writes };
}

describe("public artist intake Worker API", () => {
  it("rejects unrecognized answer fields without writing to D1", async () => {
    const { env, writes } = createEnv();
    const response = await publicArtistIntake(
      new Request("https://example.test/api/artist-intakes/public", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "save",
          token: "a".repeat(64),
          answers: { unexpected: "value" },
          logoPath: null,
          logoName: null,
          finish: false,
          consent: true,
        }),
      }),
      env,
    );

    expect(response.status).toBe(400);
    expect(writes).toHaveLength(0);
  });

  it("requires explicit consent before changing a public intake", async () => {
    const { env, writes } = createEnv();
    const response = await publicArtistIntake(
      new Request("https://example.test/api/artist-intakes/public", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "save",
          token: "a".repeat(64),
          answers: {},
          logoPath: null,
          logoName: null,
          finish: false,
          consent: false,
        }),
      }),
      env,
    );

    expect(response.status).toBe(400);
    expect(writes).toHaveLength(0);
  });

  it("saves a partial answer with consent using the token-authorized record", async () => {
    const { env, writes } = createEnv();
    const response = await publicArtistIntake(
      new Request("https://example.test/api/artist-intakes/public", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "save",
          token: "a".repeat(64),
          answers: { career_story: "Estou começando agora." },
          logoPath: null,
          logoName: null,
          finish: false,
          consent: true,
        }),
      }),
      env,
    );

    expect(response.status).toBe(200);
    expect(writes).toHaveLength(1);
    expect(writes[0]?.[0]).toBe(JSON.stringify({ career_story: "Estou começando agora." }));
    expect(writes[0]?.[7]).toBe("00000000-0000-4000-8000-000000000001");
  });
});
