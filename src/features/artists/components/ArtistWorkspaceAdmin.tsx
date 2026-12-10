import { useEffect, useState } from "react";
import { Plus, Save, Trash2, Upload } from "lucide-react";
import { type PortalModule } from "../lib/artist-program";
import {
  useWorkspaceAdmin,
  workspaceSections,
  type WorkspaceKind,
} from "../hooks/useWorkspaceAdmin";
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
  const [kind, setKind] = useState<WorkspaceKind>("tasks");
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const workspace = useWorkspaceAdmin(kind, intakeId, artistUserId);
  const rows = workspace.rows;
  const busy = workspace.save.isPending || workspace.remove.isPending;
  const config = workspaceSections.find((section) => section.key === kind)!;
  useEffect(() => {
    setEditing(null);
    setForm(empty());
    setFile(null);
    setMessage("");
    setError("");
  }, [kind]);
  const set = (key: keyof ReturnType<typeof empty>, value: string | number | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));
  const edit = (row: (typeof rows)[number]) => {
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
    setError("");
    setMessage("");
    try {
      await workspace.save.mutateAsync({ editing, form, file, rows });
      setEditing(null);
      setForm(empty());
      setFile(null);
      setMessage("Conteúdo salvo no workspace do artista.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao salvar.");
    }
  };
  const remove = async (row: (typeof rows)[number]) => {
    if (!window.confirm("Excluir este item do portal do artista?")) return;
    setError("");
    try {
      await workspace.remove.mutateAsync(row);
      if (editing === row.id) {
        setEditing(null);
        setForm(empty());
      }
      setMessage(
        "Item excluído do workspace. Arquivos físicos são preservados para não quebrar outras referências.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao excluir.");
    }
  };
  return (
    <div>
      <h3>Conteúdo das áreas contratadas</h3>
      <p>
        Os itens desta aba são salvos no workspace do artista no Worker. A exibição autenticada no
        portal do artista será habilitada em uma etapa posterior. Para branding e diagnóstico, use a
        aba de dossiê.
      </p>
      <div className="unk-program-tabs">
        {workspaceSections.map((s) => (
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
          Este módulo não está na seleção atual de serviços. Você pode preparar o conteúdo, mas ele
          só fica acessível quando houver um contrato vigente que inclua esta área.
        </p>
      )}
      {error && (
        <p role="alert" className="unk-error">
          {error}
        </p>
      )}
      {workspace.loadError && (
        <p role="alert" className="unk-error">
          {workspace.loadError}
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
          <input required value={form.title} onChange={(e) => set("title", e.target.value)} />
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
              <select value={form.status} onChange={(e) => set("status", e.target.value)}>
                <option value="pending">A fazer</option>
                <option value="doing">Em andamento</option>
                <option value="review">Em revisão</option>
                <option value="done">Concluída</option>
              </select>
            </label>
            <label>
              Prioridade
              <select value={form.priority} onChange={(e) => set("priority", e.target.value)}>
                <option value="low">Baixa</option>
                <option value="medium">Média</option>
                <option value="high">Alta</option>
              </select>
            </label>
            <label>
              Responsável
              <input value={form.assignee} onChange={(e) => set("assignee", e.target.value)} />
            </label>
          </div>
        )}
        {kind === "social" && (
          <>
            <div className="unk-form-grid">
              <label>
                Canal
                <select value={form.channel} onChange={(e) => set("channel", e.target.value)}>
                  <option value="instagram">Instagram</option>
                  <option value="tiktok">TikTok</option>
                  <option value="youtube">YouTube</option>
                </select>
              </label>
              <label>
                Etapa
                <select value={form.status} onChange={(e) => set("status", e.target.value)}>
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
              <textarea value={form.script} onChange={(e) => set("script", e.target.value)} />
            </label>
            <label>
              Legenda
              <textarea value={form.caption} onChange={(e) => set("caption", e.target.value)} />
            </label>
            <label>
              Hashtags
              <input value={form.hashtags} onChange={(e) => set("hashtags", e.target.value)} />
            </label>
            <label>
              Link do material criativo (visualizado pelo artista)
              <input
                type="url"
                value={form.mediaUrl}
                onChange={(e) => set("mediaUrl", e.target.value)}
                placeholder="https://..."
              />
            </label>
            <label>
              Link de referência / chamada
              <input type="url" value={form.url} onChange={(e) => set("url", e.target.value)} />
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
              <select value={form.folder} onChange={(e) => set("folder", e.target.value)}>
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
              <button disabled={busy} className="unk-danger" onClick={() => void remove(row)}>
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
