import { supabase } from "@/integrations/supabase/client";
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

type IntakeRpcResult = {
  data: unknown;
  error: { message: string } | null;
};

const callIntakeRpc = (
  name: "get_artist_intake" | "save_artist_intake",
  args: Record<string, unknown>,
) => {
  const rpc = supabase.rpc as unknown as (
    this: typeof supabase,
    name: "get_artist_intake" | "save_artist_intake",
    args: Record<string, unknown>,
  ) => Promise<IntakeRpcResult>;
  return rpc.call(supabase, name, args);
};

export async function getPublicIntake(token: string): Promise<PublicIntake> {
  const { data, error } = await callIntakeRpc("get_artist_intake", {
    p_token: token,
  });
  if (error) throw new Error(error.message);
  if (!data) {
    throw new Error("Este link não está disponível. Ele pode ter expirado ou sido encerrado.");
  }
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
  const { error } = await callIntakeRpc("save_artist_intake", {
    p_token: input.token,
    p_answers: input.answers,
    p_logo_path: input.logoPath,
    p_logo_name: input.logoName,
    p_finish: input.finish,
    p_consent: input.consent,
  });
  if (error) throw error;
}

export async function uploadPublicIntakeLogo(input: {
  token: string;
  file: File;
  answers: Answers;
  consent: boolean;
}) {
  const { data, error } = await supabase.functions.invoke("artistic-intake-upload", {
    body: {
      token: input.token,
      name: input.file.name,
      mime: input.file.type,
      size: input.file.size,
    },
  });
  if (error || !data?.path || !data?.upload_token) {
    throw new Error("Não foi possível preparar o envio. Tente novamente.");
  }

  const { error: uploadError } = await supabase.storage
    .from("artist-intake-logos")
    .uploadToSignedUrl(data.path, data.upload_token, input.file, {
      contentType: input.file.type,
    });
  if (uploadError) throw uploadError;

  await savePublicIntake({
    token: input.token,
    answers: input.answers,
    logoPath: data.path,
    logoName: input.file.name,
    finish: false,
    consent: input.consent,
  });
  return data.path as string;
}
