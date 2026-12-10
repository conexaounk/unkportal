import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { artistWorkerRequest } from "../lib/workerApi";
import { validateStudioFile } from "../lib/studio";
import { removeStudioFile, uploadStudioFile } from "../lib/studioStorage";
import type { PortalModule } from "../lib/artist-program";

export type WorkspaceKind = "tasks" | "studio" | "social" | "milestones" | "decisions" | "agenda";
export type WorkspaceForm = {
  title: string;
  description: string;
  due: string;
  status: string;
  priority: string;
  assignee: string;
  phase: number;
  done: boolean;
  folder: string;
  channel: string;
  caption: string;
  script: string;
  hashtags: string;
  url: string;
  mediaUrl: string;
};
export type WorkspaceRecord = {
  id: string;
  intake_id?: string;
  title?: string | null;
  name?: string | null;
  description?: string | null;
  note?: string | null;
  due_date?: string | null;
  scheduled_for?: string | null;
  date?: string | null;
  status?: string | null;
  priority?: string | null;
  assignee?: string | null;
  phase?: number | null;
  done?: boolean | null;
  folder?: string | null;
  channel?: string | null;
  caption?: string | null;
  script?: string | null;
  hashtags?: string | null;
  link?: string | null;
  media_url?: string | null;
  storage_path?: string | null;
  size?: number | null;
  type?: string | null;
  version?: number | null;
  updated_at?: string | null;
  created_at?: string | null;
};

type WorkspaceCollection = { data: WorkspaceRecord[] };

export const workspaceSections: {
  key: WorkspaceKind;
  label: string;
  resource: string;
  module: PortalModule;
}[] = [
  {
    key: "tasks",
    label: "Tarefas",
    resource: "artist-workspace-tasks",
    module: "tasks",
  },
  {
    key: "studio",
    label: "Materiais",
    resource: "artist-workspace-files",
    module: "studio",
  },
  {
    key: "social",
    label: "Redes sociais",
    resource: "artist-workspace-posts",
    module: "social",
  },
  {
    key: "milestones",
    label: "Marcos",
    resource: "artist-workspace-milestones",
    module: "evolution",
  },
  {
    key: "decisions",
    label: "Decisões",
    resource: "artist-workspace-decisions",
    module: "evolution",
  },
  {
    key: "agenda",
    label: "Agenda",
    resource: "artist-workspace-agenda",
    module: "agenda",
  },
];

const sectionFor = (kind: WorkspaceKind) =>
  workspaceSections.find((section) => section.key === kind)!;

const intakePath = (intakeId: string) => `?intake_id=${encodeURIComponent(intakeId)}`;

function requireUpdatedAt(record: WorkspaceRecord): string {
  if (!record.updated_at) {
    throw new Error("Atualize a lista antes de editar ou excluir este item.");
  }
  return record.updated_at;
}

const workspaceItemsQuery = (kind: WorkspaceKind, intakeId: string, artistUserId: string | null) =>
  queryOptions({
    queryKey: ["artist", intakeId, "workspace-admin", kind, artistUserId],
    queryFn: async () => {
      if (kind === "agenda" && !artistUserId) return [];
      const { data } = await artistWorkerRequest<WorkspaceCollection>(
        `/api/app/${sectionFor(kind).resource}${intakePath(intakeId)}&order=created_at&direction=desc`,
      );
      return data;
    },
  });

export function useWorkspaceAdmin(
  kind: WorkspaceKind,
  intakeId: string,
  artistUserId: string | null,
) {
  const queryClient = useQueryClient();
  const query = useQuery(workspaceItemsQuery(kind, intakeId, artistUserId));
  const queryKey = ["artist", intakeId, "workspace-admin", kind, artistUserId];

  const save = useMutation({
    mutationFn: async ({
      editing,
      form,
      file,
      rows,
    }: {
      editing: string | null;
      form: WorkspaceForm;
      file: File | null;
      rows: WorkspaceRecord[];
    }) => {
      if (kind === "agenda" && !artistUserId) {
        throw new Error("Ative a conta do artista antes de criar compromissos.");
      }

      const previous = editing ? rows.find((item) => item.id === editing) : undefined;
      if (editing && !previous) {
        throw new Error("Atualize a lista antes de editar este item.");
      }

      const resource = sectionFor(kind).resource;
      const path = `/api/app/${resource}${
        editing
          ? `/${encodeURIComponent(editing)}${intakePath(intakeId)}`
          : kind === "agenda"
            ? intakePath(intakeId)
            : ""
      }`;
      let payload: Record<string, unknown> = {
        intake_id: intakeId,
        title: form.title.trim(),
      };
      let uploaded: string | null = null;

      if (kind === "tasks") {
        payload = {
          ...payload,
          description: form.description,
          status: form.status,
          priority: form.priority,
          assignee: form.assignee,
          due_date: form.due || null,
        };
      }
      if (kind === "social") {
        payload = {
          ...payload,
          description: form.description,
          status: form.status,
          channel: form.channel,
          scheduled_for: form.due ? new Date(`${form.due}T12:00:00-03:00`).toISOString() : null,
          caption: form.caption,
          script: form.script,
          hashtags: form.hashtags,
          link: form.url || null,
          media_url: form.mediaUrl || null,
        };
      }
      if (kind === "milestones") {
        payload = {
          ...payload,
          phase: form.phase,
          done: form.done,
          done_at: form.done ? new Date().toISOString() : null,
        };
      }
      if (kind === "decisions") {
        payload = { ...payload, note: form.description };
      }
      if (kind === "agenda") {
        if (!form.due) throw new Error("Informe a data do compromisso.");
        payload = {
          ...payload,
          date: `${form.due}T12:00:00-03:00`,
          category: "meeting",
        };
      }
      if (kind === "studio") {
        if (!file && !previous) throw new Error("Selecione o arquivo.");
        if (file) validateStudioFile(file);
        payload = {
          intake_id: intakeId,
          name: form.title.trim(),
          folder: form.folder,
        };
      }

      if (editing) payload.updated_at = requireUpdatedAt(previous!);

      try {
        if (kind === "studio" && file) {
          uploaded = await uploadStudioFile(intakeId, form.folder, file);
          payload.storage_path = uploaded;
        }
        return await artistWorkerRequest<WorkspaceRecord>(path, {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        });
      } catch (error) {
        if (uploaded) {
          try {
            await removeStudioFile(uploaded);
          } catch (cleanupError) {
            throw new AggregateError(
              [error, cleanupError],
              "Não foi possível salvar o material nem limpar o upload temporário.",
            );
          }
        }
        throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  const remove = useMutation({
    mutationFn: async (record: WorkspaceRecord) => {
      const updatedAt = requireUpdatedAt(record);
      await artistWorkerRequest(
        `/api/app/${sectionFor(kind).resource}/${encodeURIComponent(record.id)}${intakePath(intakeId)}&updated_at=${encodeURIComponent(updatedAt)}`,
        { method: "DELETE" },
      );
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  return {
    rows: query.data ?? [],
    loadError: query.error instanceof Error ? query.error.message : "",
    save,
    remove,
  };
}
