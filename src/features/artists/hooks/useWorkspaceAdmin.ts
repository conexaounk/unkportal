import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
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
  version?: number | null;
};

type WorkspaceDbError = { message: string };
type WorkspaceListResult = {
  data: WorkspaceRecord[] | null;
  error: WorkspaceDbError | null;
};
type WorkspaceSingleResult = {
  data: { id: string } | null;
  error: WorkspaceDbError | null;
};
type WorkspaceTable = {
  select(columns: string): {
    eq(
      column: string,
      value: string | null,
    ): {
      order(column: string, options: { ascending: boolean }): PromiseLike<WorkspaceListResult>;
    };
  };
  insert(values: Record<string, unknown>): {
    select(columns: string): {
      single(): PromiseLike<WorkspaceSingleResult>;
    };
  };
  update(values: Record<string, unknown>): {
    eq(
      column: string,
      value: string,
    ): {
      select(columns: string): {
        single(): PromiseLike<WorkspaceSingleResult>;
      };
    };
  };
  delete(): {
    eq(
      column: string,
      value: string,
    ): {
      select(columns: string): {
        single(): PromiseLike<WorkspaceSingleResult>;
      };
    };
  };
};
const workspaceDb = supabase as unknown as {
  from(table: string): WorkspaceTable;
};

export const workspaceSections: {
  key: WorkspaceKind;
  label: string;
  table: string;
  module: PortalModule;
}[] = [
  { key: "tasks", label: "Tarefas", table: "artist_workspace_tasks", module: "tasks" },
  { key: "studio", label: "Materiais", table: "artist_workspace_files", module: "studio" },
  { key: "social", label: "Redes sociais", table: "artist_workspace_posts", module: "social" },
  { key: "milestones", label: "Marcos", table: "artist_workspace_milestones", module: "evolution" },
  { key: "decisions", label: "Decisões", table: "artist_workspace_decisions", module: "evolution" },
  { key: "agenda", label: "Agenda", table: "agenda_items", module: "agenda" },
];

const sectionFor = (kind: WorkspaceKind) =>
  workspaceSections.find((section) => section.key === kind)!;

const workspaceItemsQuery = (kind: WorkspaceKind, intakeId: string, artistUserId: string | null) =>
  queryOptions({
    queryKey: ["artist", intakeId, "workspace-admin", kind, artistUserId],
    queryFn: async () => {
      if (kind === "agenda" && !artistUserId) return [];
      const { data, error } = await workspaceDb
        .from(sectionFor(kind).table)
        .select("*")
        .eq(
          kind === "agenda" ? "user_id" : "intake_id",
          kind === "agenda" ? artistUserId : intakeId,
        )
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data ?? [];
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
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw new Error(authError.message);
      if (!user) throw new Error("Sessão encerrada.");

      const section = sectionFor(kind);
      const link = kind === "agenda" ? { user_id: artistUserId } : { intake_id: intakeId };
      let row: Record<string, unknown> = { ...link, title: form.title.trim() };
      let uploaded: string | null = null;
      try {
        if (kind === "tasks")
          row = {
            ...row,
            description: form.description,
            status: form.status,
            priority: form.priority,
            assignee: form.assignee,
            due_date: form.due || null,
            ...(!editing ? { created_by: user.id } : {}),
          };
        if (kind === "social")
          row = {
            ...row,
            description: form.description,
            status: form.status,
            channel: form.channel,
            scheduled_for: form.due ? `${form.due}T12:00:00-03:00` : null,
            caption: form.caption,
            script: form.script,
            hashtags: form.hashtags,
            link: form.url || null,
            media_url: form.mediaUrl || null,
          };
        if (kind === "milestones")
          row = {
            ...row,
            phase: form.phase,
            done: form.done,
            done_at: form.done ? new Date().toISOString() : null,
          };
        if (kind === "decisions") row = { ...row, note: form.description };
        if (kind === "agenda") {
          if (!artistUserId)
            throw new Error("Ative a conta do artista antes de criar compromissos.");
          if (!form.due) throw new Error("Informe a data do compromisso.");
          row = {
            ...row,
            description: form.description,
            date: `${form.due}T12:00:00-03:00`,
            category: "meeting",
          };
        }
        if (kind === "studio") {
          const previous = rows.find((item) => item.id === editing);
          if (!file && !previous) throw new Error("Selecione o arquivo.");
          if (file) {
            if (file.size > 20 * 1024 * 1024) throw new Error("O limite por arquivo é 20 MB.");
            uploaded = `artist/${intakeId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "-")}`;
            const { error } = await supabase.storage.from("studio-files").upload(uploaded, file);
            if (error) throw new Error(error.message);
          }
          row = {
            ...link,
            name: form.title.trim(),
            folder: form.folder,
            approval: "pending",
            ...(!editing ? { created_by: user.id } : {}),
            ...(file
              ? {
                  storage_path: uploaded,
                  size: file.size,
                  type: file.type,
                  version: (previous?.version || 0) + 1,
                }
              : {}),
          };
        }
        const request = editing
          ? workspaceDb.from(section.table).update(row).eq("id", editing)
          : workspaceDb.from(section.table).insert(row);
        const { data, error } = await request.select("id").single();
        if (error || !data) throw new Error(error?.message || "Nenhum registro foi salvo.");
      } catch (error) {
        if (uploaded) await supabase.storage.from("studio-files").remove([uploaded]);
        throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await workspaceDb
        .from(sectionFor(kind).table)
        .delete()
        .eq("id", id)
        .select("id")
        .single();
      if (error || !data) throw new Error(error?.message || "Nenhum item excluído.");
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
