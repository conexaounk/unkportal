import { useQuery } from "@tanstack/react-query";
import { artistsQuery } from "./useArtists";

/** Artista atual (reaproveita o cache da lista). */
export function useArtist(intakeId: string) {
  const q = useQuery(artistsQuery);
  return { ...q, artist: q.data?.find((a) => a.id === intakeId) ?? null };
}
