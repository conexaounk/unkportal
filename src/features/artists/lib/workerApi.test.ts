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
      message: expect.stringContaining("Cloudflare Pages Functions"),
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
