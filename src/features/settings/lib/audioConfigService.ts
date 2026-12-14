import { artistWorkerBlobRequest, artistWorkerRequest } from "@/features/artists/lib/workerApi";
import { supabase } from "@/integrations/supabase/client";

export interface AudioConfig {
  id?: string;
  profile_id?: string | null;
  song_name: string;
  composer: string;
  /** Chave persistente no bucket unk-music, normalmente audio/... . */
  audio_url: string;
  audio_duration?: number | null;
  trim_start?: number | null;
  trim_end?: number | null;
  volume?: number | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

type AudioCollection = { data: AudioConfig[]; limit: number; offset: number };

export async function getActiveAudioConfig(): Promise<AudioConfig | null> {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) return null;

    const result = await artistWorkerRequest<AudioCollection>(
      "/api/app/audio-settings?is_active=1&limit=1",
    );
    return result.data[0] ?? null;
  } catch (error) {
    console.error("Erro ao buscar config de áudio:", error);
    return null;
  }
}

export async function getAllAudioConfigs(): Promise<AudioConfig[]> {
  try {
    const result = await artistWorkerRequest<AudioCollection>(
      "/api/app/audio-settings?order=created_at&direction=desc",
    );
    return result.data;
  } catch (error) {
    console.error("Erro ao buscar configs de áudio:", error);
    return [];
  }
}

export async function saveAudioConfig(config: AudioConfig): Promise<AudioConfig | null> {
  try {
    const payload = {
      song_name: config.song_name,
      composer: config.composer,
      audio_url: config.audio_url,
      audio_duration: config.audio_duration ?? null,
      trim_start: config.trim_start ?? 0,
      trim_end: config.trim_end ?? 100,
      volume: config.volume ?? 0.5,
      is_active: !!config.is_active,
    };
    return config.id
      ? await artistWorkerRequest<AudioConfig>(
          `/api/app/audio-settings/${encodeURIComponent(config.id)}`,
          { method: "PATCH", body: JSON.stringify(payload) },
        )
      : await artistWorkerRequest<AudioConfig>("/api/app/audio-settings", {
          method: "POST",
          body: JSON.stringify(payload),
        });
  } catch (error) {
    console.error("Erro ao salvar config de áudio:", error);
    return null;
  }
}

export async function activateAudioConfig(configId: string): Promise<boolean> {
  try {
    const configs = await getAllAudioConfigs();
    await Promise.all(
      configs
        .filter((config) => config.id && config.id !== configId && config.is_active)
        .map((config) =>
          artistWorkerRequest(`/api/app/audio-settings/${encodeURIComponent(config.id!)}`, {
            method: "PATCH",
            body: JSON.stringify({ is_active: false }),
          }),
        ),
    );
    await artistWorkerRequest(`/api/app/audio-settings/${encodeURIComponent(configId)}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: true }),
    });
    return true;
  } catch (error) {
    console.error("Erro ao ativar config de áudio:", error);
    return false;
  }
}

export async function deleteAudioConfig(configId: string): Promise<boolean> {
  try {
    await artistWorkerRequest(`/api/app/audio-settings/${encodeURIComponent(configId)}`, {
      method: "DELETE",
    });
    return true;
  } catch (error) {
    console.error("Erro ao deletar config de áudio:", error);
    return false;
  }
}

export async function uploadAudioFile(file: File, fileName: string): Promise<string | null> {
  try {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-180) || "audio";
    const key = `audio/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
    const form = new FormData();
    form.set("key", key);
    form.set("file", file);
    const uploaded = await artistWorkerRequest<{ key: string }>("/api/app/files/login-audio", {
      method: "POST",
      body: form,
    });
    return uploaded.key;
  } catch (error) {
    console.error("Erro ao upload de áudio:", error);
    return null;
  }
}

export async function resolveAudioPreview(audioKey: string): Promise<string> {
  if (audioKey.startsWith("blob:")) return audioKey;
  if (!audioKey.startsWith("audio/") && !audioKey.startsWith("login-audio/")) {
    throw new Error("A configuração de áudio não possui uma chave R2 válida.");
  }
  const blob = await artistWorkerBlobRequest(
    `/api/app/files/login-audio?key=${encodeURIComponent(audioKey)}`,
  );
  return URL.createObjectURL(blob);
}

export async function deleteAudioFile(audioKey: string): Promise<boolean> {
  if (
    !audioKey ||
    audioKey.startsWith("blob:") ||
    (!audioKey.startsWith("audio/") && !audioKey.startsWith("login-audio/"))
  ) {
    return false;
  }
  try {
    await artistWorkerRequest(`/api/app/files/login-audio?key=${encodeURIComponent(audioKey)}`, {
      method: "DELETE",
    });
    return true;
  } catch (error) {
    console.error("Erro ao excluir arquivo de áudio:", error);
    return false;
  }
}
