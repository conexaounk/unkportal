import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { managedIntakeSchema } from "./managedIntake";

type WorkerResponse = { intakeId?: string; error?: string };

export const saveManagedIntake = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => managedIntakeSchema.parse(input))
  .handler(async ({ data }) => {
    const authorization = getRequest()?.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) {
      throw new Error("Sessão não autorizada para salvar o cadastro.");
    }
    const baseUrl = (
      process.env["UNK_API_URL"] ||
      process.env["VITE_UNK_API_URL"] ||
      "https://api.sejaunk.app"
    ).replace(/\/+$/, "");
    const response = await fetch(`${baseUrl}/api/artist-intakes/managed`, {
      method: "POST",
      headers: {
        authorization,
        "content-type": "application/json",
      },
      body: JSON.stringify(data),
    });
    let payload: WorkerResponse;
    try {
      payload = (await response.json()) as WorkerResponse;
    } catch {
      throw new Error("O Worker não retornou uma resposta válida para o cadastro.");
    }
    if (!response.ok || !payload.intakeId) {
      throw new Error(payload.error || "Não foi possível salvar o cadastro no D1.");
    }
    return { intakeId: payload.intakeId };
  });
