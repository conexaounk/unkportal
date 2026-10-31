/* eslint-disable @typescript-eslint/no-explicit-any -- Regenerate Supabase types after migration. */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Save, Trash2, Upload } from "lucide-react";
import { type PortalModule } from "@/lib/artist-program";

type Kind =
  "tasks" | "studio" | "social" | "milestones" | "decisions" | "agenda";
const sections: {
  key: Kind;
  label: string;
  table: string;
  module: PortalModule;
}[] = [
  {
    key: "tasks",
    label: "Tarefas",
    table: "artist_workspace_tasks",
    module: "tasks",
  },
  {
    key: "studio",
    label: "Materiais",
    table: "artist_workspace_files",
    module: "studio",
  },
  {
    key: "social",
    label: "Redes sociais",
    table: "artist_workspace_posts",
    module: "social",
  },
  {
    key: "milestones",
    label: "Marcos",
    table: "artist_workspace_milestones",
    module: "evolution",
  },
  {
    key: "decisions",
    label: "Decisões",
    table: "artist_workspace_decisions",
    module: "evolution",
  },
  { key: "agenda", label: "Agenda", table: "agenda_items", module: "agenda" },
];
const empty = () => ({
  title: "",
  description: "",
  due: "",
  status: "pending",
  priority: "medium",
  assignee: "Equipe UNK",
  phase: 1,
  done: false,
  folder: "Documentos",
  channel: "instagram",
  caption: "",
  script: "",
  hashtags: "",
  url: "",
  mediaUrl: "",
});
export default function ArtistWorkspaceAdmin({
  intakeId,
  artistUserId,
  modules,
}: {
  intakeId: string;
  artistUserId: string | null;
  modules: PortalModule[];
}) {
  const [kind, setKind] = useState<Kind>("tasks");
  const [rows, setRows] = useState<any[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const config = sections.find((s) => s.key === kind)!;
  const load = useCallback(async () => {
    if (kind === "agenda" && !artistUserId) {
      setRows([]);
      return;
    }
    const { data, error: fault } = await (supabase as any)
      .from(config.table)
      .select("*")
      .eq(
        kind === "agenda" ? "user_id" : "intake_id",
        kind === "agenda" ? artistUserId : intakeId,
      )
      .order("created_at", { ascending: false });
    if (fault) throw new Error(fault.message);
    setRows(data || []);
  }, [kind, artistUserId, intakeId, config.table]);
  useEffect(() => {
    setEditing(null);
    setForm(empty());
    setFile(null);
    setMessage("");
    setError("");
    void load().catch((e) => setError(e.message));
  }, [load]);
  const set = (key: keyof ReturnType<typeof empty>, value: any) =>
    setForm((f) => ({ ...f, [key]: value }));
  const edit = (row: any) => {
    setEditing(row.id);
    setFile(null);
    setForm({
      ...empty(),
      title: row.title || row.name || "",
      description: row.description || row.note || "",
      due: (row.due_date || row.scheduled_for || row.date || "").slice(0, 10),
      status: row.status || "pending",
      priority: row.priority || "medium",
      assignee: row.assignee || "Equipe UNK",
      phase: row.phase || 1,
      done: !!row.done,
      folder: row.folder || "Documentos",
      channel: row.channel || "instagram",
      caption: row.caption || "",
      script: row.script || "",
      hashtags: row.hashtags || "",
      url: row.link || "",
      mediaUrl: row.media_url || "",
    });
  };
  const save = async () => {
    if (busy) return;
    if (!form.title.trim()) {
      setError("Informe o título.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    let uploaded: string | null = null;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Sessão encerrada.");
      const link =
        kind === "agenda" ? { user_id: artistUserId } : { intake_id: intakeId };
      let row: any = { ...link, title: form.title.trim() };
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
          throw new Error(
            "Ative a conta do artista antes de criar compromissos.",
          );
        if (!form.due) throw new Error("Informe a data do compromisso.");
        row = {
          ...row,
          description: form.description,
          date: `${form.due}T12:00:00-03:00`,
          category: "meeting",
        };
      }
      if (kind === "studio") {
        const previous = rows.find((r) => r.id === editing);
        if (!file && !previous) throw new Error("Selecione o arquivo.");
        if (file) {
          if (file.size > 20 * 1024 * 1024)
            throw new Error("O limite por arquivo é 20 MB.");
          uploaded = `artist/${intakeId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "-")}`;
          const { error: fault } = await supabase.storage
            .from("studio-files")
            .upload(uploaded, file);
          if (fault) throw new Error(fault.message);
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
        ? (supabase as any).from(config.table).update(row).eq("id", editing)
        : (supabase as any).from(config.table).insert(row);
      const { data: saved, error: fault } = await request.select("id").single();
      if (fault || !saved)
        throw new Error(fault?.message || "Nenhum registro foi salvo.");
      setEditing(null);
      setForm(empty());
      setFile(null);
      await load();
      setMessage("Conteúdo salvo no portal do artista.");
    } catch (e) {
      if (uploaded)
        await supabase.storage.from("studio-files").remove([uploaded]);
      setError(e instanceof Error ? e.message : "Falha ao salvar.");
    } finally {
      setBusy(false);
    }
  };
  const remove = async (row: any) => {
    if (!window.confirm("Excluir este item do portal do artista?")) return;
    setBusy(true);
    setError("");
    try {
      const { data, error: fault } = await (supabase as any)
        .from(config.table)
        .delete()
        .eq("id", row.id)
        .select("id")
        .single();
      if (fault || !data)
        throw new Error(fault?.message || "Nenhum item excluído.");
      await load();
      if (editing === row.id) {
        setEditing(null);
        setForm(empty());
      }
      setMessage(
        "Item excluído. Arquivos físicos são preservados para não quebrar outras referências.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao excluir.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <h3>Conteúdo das áreas contratadas</h3>
      <p>
        Os itens desta aba são gravados nas mesmas tabelas utilizadas pelo
        portal do artista. Para branding e diagnóstico, use a aba de dossiê.
      </p>
      <div className="unk-program-tabs">
        {sections.map((s) => (
          <button
            type="button"
            key={s.key}
            aria-pressed={kind === s.key}
            onClick={() => setKind(s.key)}
          >
            {s.label}
          </button>
        ))}
      </div>
      {!modules.includes(config.module) && (
        <p className="unk-notice">
          Este módulo não está na seleção atual de serviços. Você pode preparar
          o conteúdo, mas ele só fica acessível quando houver um contrato
          vigente que inclua esta área.
        </p>
      )}
      {error && (
        <p role="alert" className="unk-error">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="unk-notice">
          {message}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
        className="unk-entry"
      >
        <h3>{editing ? "Editar item" : "Novo item"}</h3>
        <label>
          Título
          <input
            required
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </label>
        {kind !== "studio" && kind !== "milestones" && (
          <label>
            {kind === "decisions" ? "Decisão / orientação" : "Descrição"}
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </label>
        )}
        {["tasks", "social", "agenda"].includes(kind) && (
          <label>
            Data
            <input
              type="date"
              required={kind === "agenda"}
              value={form.due}
              onChange={(e) => set("due", e.target.value)}
            />
          </label>
        )}
        {kind === "tasks" && (
          <div className="unk-form-grid">
            <label>
              Situação
              <select
                value={form.status}
                onChange={(e) => set("status", e.target.value)}
              >
                <option value="pending">A fazer</option>
                <option value="doing">Em andamento</option>
                <option value="review">Em revisão</option>
                <option value="done">Concluída</option>
              </select>
            </label>
            <label>
              Prioridade
              <select
                value={form.priority}
                onChange={(e) => set("priority", e.target.value)}
              >
                <option value="low">Baixa</option>
                <option value="medium">Média</option>
                <option value="high">Alta</option>
              </select>
            </label>
            <label>
              Responsável
              <input
                value={form.assignee}
                onChange={(e) => set("assignee", e.target.value)}
              />
            </label>
          </div>
        )}
        {kind === "social" && (
          <>
            <div className="unk-form-grid">
              <label>
                Canal
                <select
                  value={form.channel}
                  onChange={(e) => set("channel", e.target.value)}
                >
                  <option value="instagram">Instagram</option>
                  <option value="tiktok">TikTok</option>
                  <option value="youtube">YouTube</option>
                </select>
              </label>
              <label>
                Etapa
                <select
                  value={form.status}
                  onChange={(e) => set("status", e.target.value)}
                >
                  {[
                    "pending",
                    "idea",
                    "production",
                    "review",
                    "approved",
                    "scheduled",
                    "published",
                  ].map((v) => (
                    <option key={v} value={v}>
                      {
                        {
                          pending: "Planejado",
                          idea: "Ideia",
                          production: "Produção",
                          review: "Revisão",
                          approved: "Aprovado",
                          scheduled: "Agendado",
                          published: "Publicado",
                        }[v]
                      }
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Roteiro
              <textarea
                value={form.script}
                onChange={(e) => set("script", e.target.value)}
              />
            </label>
            <label>
              Legenda
              <textarea
                value={form.caption}
                onChange={(e) => set("caption", e.target.value)}
              />
            </label>
            <label>
              Hashtags
              <input
                value={form.hashtags}
                onChange={(e) => set("hashtags", e.target.value)}
              />
            </label>
            <label>
              Link do material criativo (visualizado pelo artista)
              <input type="url" value={form.mediaUrl} onChange={(e) => set("mediaUrl", e.target.value)} placeholder="https://..." />
            </label>
            <label>
              Link de referência / chamada
              <input
                type="url"
                value={form.url}
                onChange={(e) => set("url", e.target.value)}
              />
            </label>
          </>
        )}
        {kind === "milestones" && (
          <>
            <label>
              Etapa
              <input
                type="number"
                min={1}
                max={20}
                value={form.phase}
                onChange={(e) => set("phase", Number(e.target.value))}
              />
            </label>
            <label className="unk-check">
              <input
                type="checkbox"
                checked={form.done}
                onChange={(e) => set("done", e.target.checked)}
              />
              <span>Marco concluído</span>
            </label>
          </>
        )}
        {kind === "studio" && (
          <>
            <label>
              Pasta
              <select
                value={form.folder}
                onChange={(e) => set("folder", e.target.value)}
              >
                {[
                  "Identidade visual",
                  "Logos",
                  "Fotografias",
                  "Presskit",
                  "Capas",
                  "Artes para redes",
                  "Vídeos",
                  "Documentos",
                  "Aprovados",
                ].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            <label>
              Arquivo (até 20 MB)
              <input
                key={editing || "new"}
                type="file"
                required={!editing}
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </>
        )}
        <div className="unk-program-toolbar">
          <button disabled={busy} className="unk-primary">
            {kind === "studio" ? <Upload size={16} /> : <Save size={16} />}
            Salvar no portal
          </button>
          {editing && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setEditing(null);
                setForm(empty());
                setFile(null);
              }}
            >
              <Plus size={16} />
              Novo item
            </button>
          )}
        </div>
      </form>
      <div>
        {rows.map((row) => (
          <article key={row.id} className="unk-entry">
            <h3>{row.title || row.name}</h3>
            <p>{row.description || row.note || row.folder || ""}</p>
            <div className="unk-program-toolbar">
              <button disabled={busy} onClick={() => edit(row)}>
                Editar
              </button>
              <button
                disabled={busy}
                className="unk-danger"
                onClick={() => void remove(row)}
              >
                <Trash2 size={15} />
                Excluir
              </button>
            </div>
          </article>
        ))}
        {!rows.length && <p className="unk-empty">Nenhum item nesta área.</p>}
      </div>
    </div>
  );
}
