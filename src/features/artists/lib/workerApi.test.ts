import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArtistWorkerError, artistWorkerRequest } from "./workerApi";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession: mocks.getSession } },
}));

beforeEach(() => {
  mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("artistWorkerRequest", () => {
  it("uses the UNK Worker and forwards the Supabase Bearer token", async () => {
    mocks.getSession.mockResolvedValue({
      data: { session: { access_token: "test-token" } },
      error: null,
    });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('{"data":[]}', {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(artistWorkerRequest("/api/artist-intakes")).resolves.toEqual({ data: [] });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.sejaunk.app/api/artist-intakes",
      expect.objectContaining({
        cache: "no-store",
        headers: expect.any(Headers),
      }),
    );
    const headers = fetchMock.mock.calls[0][1].headers as Headers;
    expect(headers.get("authorization")).toBe("Bearer test-token");
  });

  it("reports when a Pages API route returns HTML instead of JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("<!doctype html>", {
          status: 200,
          headers: { "content-type": "text/html" },
        }),
      ),
    );

    await expect(artistWorkerRequest("/api/artist-intakes")).rejects.toMatchObject({
      name: "ArtistWorkerError",
      status: 200,
      message: expect.stringContaining("api.sejaunk.app"),
    });
  });

  it("rejects a null JSON response instead of returning it as valid data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("null", {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    await expect(artistWorkerRequest("/api/artist-intakes")).rejects.toBeInstanceOf(
      ArtistWorkerError,
    );
  });
});
