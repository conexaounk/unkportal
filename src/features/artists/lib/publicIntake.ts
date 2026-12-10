import { artistWorkerRequest } from "./workerApi";
import { z } from "zod";
import type { Answers } from "./model";

const publicIntakeSchema = z.object({
  id: z.string().uuid(),
  artist_name: z.string(),
  genre: z.string(),
  answers: z.record(z.union([z.string(), z.array(z.string())])),
  status: z.string(),
  logo_path: z.string().nullable(),
  logo_name: z.string().nullable(),
  consent_at: z.string().nullable(),
});

export type PublicIntake = z.infer<typeof publicIntakeSchema>;

type PublicIntakeLogo = { path: string };

export async function getPublicIntake(token: string): Promise<PublicIntake> {
  const data = await artistWorkerRequest<unknown>("/api/artist-intakes/public", {
    method: "POST",
    body: JSON.stringify({ action: "get", token }),
  });
  const parsed = publicIntakeSchema.safeParse(data);
  if (!parsed.success) throw new Error("O link retornou dados inválidos. Peça um novo link à UNK.");
  return parsed.data;
}

export async function savePublicIntake(input: {
  token: string;
  answers: Answers;
  logoPath: string | null;
  logoName: string | null;
  finish: boolean;
  consent: boolean;
}) {
  return artistWorkerRequest<{ saved: true; completed: boolean }>("/api/artist-intakes/public", {
    method: "POST",
    body: JSON.stringify({
      action: "save",
      token: input.token,
      answers: input.answers,
      logoPath: input.logoPath,
      logoName: input.logoName,
      finish: input.finish,
      consent: input.consent,
    }),
  });
}

export async function uploadPublicIntakeLogo(input: {
  token: string;
  file: File;
  answers: Answers;
  consent: boolean;
}) {
  const form = new FormData();
  form.set("token", input.token);
  form.set("file", input.file, input.file.name);
  const data = await artistWorkerRequest<PublicIntakeLogo>("/api/artist-intakes/logo", {
    method: "POST",
    body: form,
  });
  if (!data.path) throw new Error("O Worker não retornou o caminho do logo enviado.");

  await savePublicIntake({
    token: input.token,
    answers: input.answers,
    logoPath: data.path,
    logoName: input.file.name,
    finish: false,
    consent: input.consent,
  });
  return data.path;
}
