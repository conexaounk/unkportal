import { artistWorkerAssetUrl } from "@/features/artists/lib/workerApi";

/** Utilitários de chaves e URLs de arquivos mantidos no R2 pelo Worker. */
export const getDJSlug = (djName: string): string => {
  if (!djName) return "";
  const normalized = djName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/^(dj-)+/, "");
  return `dj-${normalized}`;
};

function fileUrl(key: string): string {
  return artistWorkerAssetUrl(`/api/app/files/dj-presskit?key=${encodeURIComponent(key)}`);
}

export const getDJAvatarUrl = async (djName: string): Promise<string | null> =>
  djName ? fileUrl(`dj-media/${getDJSlug(djName)}/avatars`) : null;

export const getAvatarBucketPath = (djName: string): string =>
  djName ? fileUrl(`dj-media/${getDJSlug(djName)}/avatars`) : "";

export const getPresskitBucketPath = (djName: string): string =>
  djName ? fileUrl(`dj-media/${getDJSlug(djName)}/presskit`) : "";

export const buildAvatarUrl = (djName: string, fileName: string): string =>
  fileUrl(`dj-media/${getDJSlug(djName)}/avatars/${fileName}`);

export const buildPresskitUrl = (djName: string, category: string, fileName: string): string =>
  fileUrl(`dj-media/${getDJSlug(djName)}/${category}/${fileName}`);
