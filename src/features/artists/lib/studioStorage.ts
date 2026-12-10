import { artistWorkerRequest } from "./workerApi";
import { studioStoragePath } from "./studio";

export async function uploadStudioFile(
  intakeId: string,
  folder: string,
  file: File,
): Promise<string> {
  const key = studioStoragePath(intakeId, folder, file.name, crypto.randomUUID());
  const form = new FormData();
  form.set("key", key);
  form.set("file", file);
  await artistWorkerRequest("/api/app/files/artist-files", {
    method: "POST",
    body: form,
  });
  return key;
}

export async function removeStudioFile(key: string): Promise<void> {
  await artistWorkerRequest(`/api/app/files/artist-files?key=${encodeURIComponent(key)}`, {
    method: "DELETE",
  });
}
