import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  contentColumns,
  contentPayload,
  type ContentPost,
  type ContentInput,
} from "../lib/content";

export const contentQuery = (intakeId: string) =>
  queryOptions({
    queryKey: ["artist", intakeId, "content"],
    queryFn: async (): Promise<ContentPost[]> => {
      const { data, error } = await supabase
        .from("artist_workspace_posts")
        .select(contentColumns)
        .eq("intake_id", intakeId)
        .order("created_at", { ascending: false });
      if (error) throw new Error("Não foi possível carregar os conteúdos do artista.");
      return data ?? [];
    },
  });
async function requireSession() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Sua sessão expirou. Entre novamente para salvar.");
}
export function useContentActions(intakeId: string) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ["artist", intakeId, "content"] });
  const save = useMutation({
    mutationFn: async ({ input, previous }: { input: ContentInput; previous?: ContentPost }) => {
      const payload = contentPayload(input);
      await requireSession();
      const request = previous
        ? supabase
            .from("artist_workspace_posts")
            .update({ ...payload, updated_at: new Date().toISOString() })
            .eq("id", previous.id)
            .eq("intake_id", intakeId)
            .eq("updated_at", previous.updated_at)
        : supabase.from("artist_workspace_posts").insert({ ...payload, intake_id: intakeId });
      const { data, error } = await request.select(contentColumns).single();
      if (error || !data)
        throw new Error(
          "Não foi possível salvar. Confira sua permissão ou atualize a página se outra pessoa alterou o conteúdo.",
        );
      return data;
    },
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: async (post: ContentPost) => {
      await requireSession();
      const { data, error } = await supabase
        .from("artist_workspace_posts")
        .delete()
        .eq("id", post.id)
        .eq("intake_id", intakeId)
        .eq("updated_at", post.updated_at)
        .select("id")
        .single();
      if (error || !data)
        throw new Error("Não foi possível excluir. Atualize a página e tente novamente.");
    },
    onSuccess: refresh,
  });
  return { save, remove };
}
