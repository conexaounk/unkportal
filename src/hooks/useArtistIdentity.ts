/* eslint-disable @typescript-eslint/no-explicit-any -- Regenerate types after applying the migration. */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { normalizeIdentity } from "@/components/dj/identity/theme";
export const artistIdentityKey = (djId: string) =>
  ["dj-visual-identity", djId] as const;
export function useArtistIdentity(djId?: string) {
  const query = useQuery({
    queryKey: artistIdentityKey(djId || ""),
    enabled: Boolean(djId),
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("djs")
        .select("visual_identity")
        .eq("id", djId!)
        .single();
      if (error) throw error;
      return normalizeIdentity(data?.visual_identity);
    },
  });
  return { ...query, identity: normalizeIdentity(query.data) };
}
