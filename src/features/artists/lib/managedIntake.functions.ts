import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { artistWorkerServerRequest } from "./workerServer";
import { managedIntakeSchema } from "./managedIntake";

type WorkerResponse = { intakeId?: string; error?: string };

export const saveManagedIntake = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => managedIntakeSchema.parse(input))
  .handler(async ({ data }) => {
    const payload = await artistWorkerServerRequest<WorkerResponse>("/api/artist-intakes/managed", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (!payload.intakeId) {
      throw new Error(payload.error || "Não foi possível salvar o cadastro no D1.");
    }
    return { intakeId: payload.intakeId };
  });
