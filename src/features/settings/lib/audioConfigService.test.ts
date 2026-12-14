import { beforeEach, describe, expect, it, vi } from "vitest";
import { getActiveAudioConfig } from "./audioConfigService";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  artistWorkerRequest: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession: mocks.getSession } },
}));

vi.mock("@/features/artists/lib/workerApi", () => ({
  artistWorkerRequest: mocks.artistWorkerRequest,
  artistWorkerBlobRequest: vi.fn(),
}));

beforeEach(() => {
  mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
  mocks.artistWorkerRequest.mockReset();
});

describe("getActiveAudioConfig", () => {
  it("does not call protected audio settings for an anonymous visitor", async () => {
    await expect(getActiveAudioConfig()).resolves.toBeNull();
    expect(mocks.artistWorkerRequest).not.toHaveBeenCalled();
  });

  it("loads the active audio setting for an authenticated session", async () => {
    const config = {
      id: "audio-1",
      song_name: "Faixa de entrada",
      composer: "UNK",
      audio_url: "audio/login.mp3",
      is_active: true,
    };
    mocks.getSession.mockResolvedValue({
      data: { session: { access_token: "valid-token" } },
      error: null,
    });
    mocks.artistWorkerRequest.mockResolvedValue({ data: [config] });

    await expect(getActiveAudioConfig()).resolves.toEqual(config);
    expect(mocks.artistWorkerRequest).toHaveBeenCalledWith(
      "/api/app/audio-settings?is_active=1&limit=1",
    );
  });
});
