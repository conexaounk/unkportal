import { artistWorkerRequest } from "@/features/artists/lib/workerApi";

type Profile = { data: { id: string } };
type Producer = { id: string; perfil_id?: string | null };

export async function getProducerIdForCurrentUser(): Promise<string | null> {
  const profile = await artistWorkerRequest<Profile>("/api/perfis/me");
  const producers = await artistWorkerRequest<{ data: Producer[] }>("/api/produtores?limit=500");
  return producers.data.find((producer) => producer.perfil_id === profile.data.id)?.id ?? null;
}

export async function getProducerIdSafely(): Promise<string | null> {
  try {
    return await getProducerIdForCurrentUser();
  } catch {
    return null;
  }
}
