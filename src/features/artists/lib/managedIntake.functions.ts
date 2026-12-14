import { artistWorkerRequest } from "./workerApi";
import { managedIntakeSchema } from "./managedIntake";

type WorkerResponse = { intakeId?: string; error?: string };

export async function saveManagedIntake(input: unknown) {
  const data = managedIntakeSchema.parse(input);
  const payload = await artistWorkerRequest<WorkerResponse>("/api/artist-intakes/managed", {
    method: "POST",
    body: JSON.stringify(data),
  });
  if (!payload.intakeId) {
    throw new Error(payload.error || "Não foi possível salvar o cadastro no D1.");
  }
  return { intakeId: payload.intakeId };
}
