import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { artistWorkerRequest } from "../lib/workerApi";
import { contentPayload, type ContentPost, type ContentInput } from "../lib/content";

export const contentQuery = (intakeId: string) =>
  queryOptions({
    queryKey: ["artist", intakeId, "content"],
    queryFn: async (): Promise<ContentPost[]> => {
      const response = await artistWorkerRequest<{ data: ContentPost[] }>(
        `/api/app/artist-workspace-posts?intake_id=${encodeURIComponent(intakeId)}&order=created_at&direction=desc`,
      );
      return response.data;
    },
  });

export function useContentActions(intakeId: string) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ["artist", intakeId, "content"] });
  const save = useMutation({
    mutationFn: async ({ input, previous }: { input: ContentInput; previous?: ContentPost }) => {
      const payload = contentPayload(input);
      return previous
        ? artistWorkerRequest<ContentPost>(
            `/api/app/artist-workspace-posts/${encodeURIComponent(previous.id)}?intake_id=${encodeURIComponent(intakeId)}`,
            {
              method: "PATCH",
              body: JSON.stringify({ ...payload, updated_at: previous.updated_at }),
            },
          )
        : artistWorkerRequest<ContentPost>("/api/app/artist-workspace-posts", {
            method: "POST",
            body: JSON.stringify({ ...payload, intake_id: intakeId }),
          });
    },
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: async (post: ContentPost) => {
      await artistWorkerRequest(
        `/api/app/artist-workspace-posts/${encodeURIComponent(post.id)}?intake_id=${encodeURIComponent(intakeId)}&updated_at=${encodeURIComponent(post.updated_at)}`,
        { method: "DELETE" },
      );
    },
    onSuccess: refresh,
  });
  return { save, remove };
}
