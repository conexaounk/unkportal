import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Layers3,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { artistWorkerRequest } from "../lib/workerApi";
import "../artist-program.css";

type Quota = {
  id: string;
  intake_id: string;
  contract_id: string | null;
  type: string;
  label: string;
  quantity: number;
  period: "total" | "monthly";
  starts_on: string;
  ends_on: string;
  delivery_starts_on: string | null;
  note: string;
  updated_at: string;
};

type Delivery = {
  id: string;
  intake_id: string;
  quota_id: string | null;
  creative_project_id: string | null;
  title: string;
  format: string;
  status: "briefing" | "production" | "review" | "approved" | "delivered";
  briefing: { objective?: string; format?: string; pilar?: string; [key: string]: unknown };
  out_of_scope: boolean;
  post_id: string | null;
  file_id: string | null;
  due_at: string | null;
  delivered_at: string | null;
  updated_at: string;
};

type Count = { entregues: number; em_andamento: number; briefing: number };
type Rhythm = {
  total_contratado: number;
  entregues: number;
  esperado: number;
  diferenca: number;
  restantes: number;
  status:
    "nao_iniciado" | "atrasado" | "no_ritmo" | "adiantado" | "concluido" | "excedido" | "encerrado";
};
type SummaryQuota = Quota & Count & { em_briefing: number } & Rhythm;
type Summary = {
  hoje: string;
  cotas: SummaryQuota[];
  extras: Count;
  sem_cota: Count;
};
type Collection<T> = { data: T[]; limit: number; offset: number };

const statusLabel: Record<Delivery["status"], string> = {
  briefing: "Briefing",
  production: "Produção",
  review: "Revisão",
  approved: "Aprovada",
  delivered: "Entregue",
};
const rhythmLabel: Record<Rhythm["status"], string> = {
  nao_iniciado: "Ainda não começou",
  atrasado: "Atrasado",
  no_ritmo: "No ritmo",
  adiantado: "Adiantado",
  concluido: "Concluído",
  excedido: "Acima da cota",
  encerrado: "Ciclo encerrado",
};
const formats: Record<string, string> = {
  post_estatico: "Post",
  carrossel: "Carrossel",
  reel: "Reel",
  story: "Story",
  video: "Vídeo",
  documento: "Documento",
  outro: "Outro",
};
const emptyQuota = (intakeId: string) => ({
  id: "",
  intake_id: intakeId,
  label: "",
  type: "conteudo",
  quantity: "8",
  period: "total" as "total" | "monthly",
  starts_on: "",
  ends_on: "",
  delivery_starts_on: "",
  note: "",
});
const emptyDelivery = (intakeId: string) => ({
  id: "",
  intake_id: intakeId,
  quota_id: "",
  title: "",
  format: "reel",
  status: "briefing" as Delivery["status"],
  objective: "",
  pilar: "",
  due_at: "",
  out_of_scope: false,
});

function formatDate(value: string | null | undefined) {
  if (!value) return "Sem data";
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });
}
function tone(status: Rhythm["status"]) {
  if (["atrasado", "excedido"].includes(status))
    return "border-rose-400/30 bg-rose-400/10 text-rose-200";
  if (["concluido", "no_ritmo"].includes(status))
    return "border-emerald-400/30 bg-emerald-400/10 text-emerald-200";
  if (status === "adiantado") return "border-sky-400/30 bg-sky-400/10 text-sky-200";
  return "border-white/15 bg-white/[.04] text-slate-300";
}

export function ArtistDeliveriesSection({ intakeId }: { intakeId: string }) {
  const queryClient = useQueryClient();
  const [quotaForm, setQuotaForm] = useState(() => emptyQuota(intakeId));
  const [deliveryForm, setDeliveryForm] = useState(() => emptyDelivery(intakeId));
  const [editingQuota, setEditingQuota] = useState<string | null>(null);
  const [editingDelivery, setEditingDelivery] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<"overview" | "quota" | "delivery">("overview");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const summary = useQuery({
    queryKey: ["artist-delivery-summary", intakeId],
    queryFn: () =>
      artistWorkerRequest<Summary>(
        `/api/artist-deliveries/summary?intake_id=${encodeURIComponent(intakeId)}`,
      ),
  });
  const quotas = useQuery({
    queryKey: ["artist-quotas", intakeId],
    queryFn: () =>
      artistWorkerRequest<Collection<Quota>>(
        `/api/app/artist-quotas?intake_id=${encodeURIComponent(intakeId)}&order=starts_on&direction=desc`,
      ),
  });
  const deliveries = useQuery({
    queryKey: ["artist-deliveries", intakeId],
    queryFn: () =>
      artistWorkerRequest<Collection<Delivery>>(
        `/api/app/artist-deliveries?intake_id=${encodeURIComponent(intakeId)}&order=created_at&direction=desc`,
      ),
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["artist-delivery-summary", intakeId] }),
      queryClient.invalidateQueries({ queryKey: ["artist-quotas", intakeId] }),
      queryClient.invalidateQueries({ queryKey: ["artist-deliveries", intakeId] }),
    ]);
  };
  const saveQuota = useMutation({
    mutationFn: () => {
      if (!quotaForm.label.trim() || !quotaForm.starts_on || !quotaForm.ends_on)
        throw new Error("Preencha rótulo e período da cota.");
      const body = {
        ...quotaForm,
        id: quotaForm.id || crypto.randomUUID(),
        quantity: Number(quotaForm.quantity),
        delivery_starts_on: quotaForm.delivery_starts_on || null,
      };
      return artistWorkerRequest<Quota>(
        editingQuota
          ? `/api/app/artist-quotas/${editingQuota}?intake_id=${encodeURIComponent(intakeId)}`
          : `/api/app/artist-quotas?intake_id=${encodeURIComponent(intakeId)}`,
        {
          method: editingQuota ? "PATCH" : "POST",
          body: JSON.stringify(
            editingQuota
              ? {
                  ...body,
                  updated_at: quotas.data?.data.find((row) => row.id === editingQuota)?.updated_at,
                }
              : body,
          ),
        },
      );
    },
    onSuccess: async () => {
      setQuotaForm(emptyQuota(intakeId));
      setEditingQuota(null);
      setMessage("Cota salva com sucesso.");
      setError("");
      await invalidate();
    },
    onError: (reason) =>
      setError(reason instanceof Error ? reason.message : "Não foi possível salvar a cota."),
  });
  const saveDelivery = useMutation({
    mutationFn: () => {
      if (!deliveryForm.title.trim()) throw new Error("Informe o título da entrega.");
      const body = {
        id: deliveryForm.id || crypto.randomUUID(),
        intake_id: intakeId,
        quota_id: deliveryForm.quota_id || null,
        title: deliveryForm.title,
        format: deliveryForm.format,
        status: deliveryForm.status,
        briefing: { objective: deliveryForm.objective, pilar: deliveryForm.pilar },
        out_of_scope: deliveryForm.out_of_scope,
        due_at: deliveryForm.due_at || null,
      };
      return artistWorkerRequest<Delivery>(
        editingDelivery
          ? `/api/app/artist-deliveries/${editingDelivery}?intake_id=${encodeURIComponent(intakeId)}`
          : `/api/app/artist-deliveries?intake_id=${encodeURIComponent(intakeId)}`,
        {
          method: editingDelivery ? "PATCH" : "POST",
          body: JSON.stringify(
            editingDelivery
              ? {
                  ...body,
                  updated_at: deliveries.data?.data.find((row) => row.id === editingDelivery)
                    ?.updated_at,
                }
              : body,
          ),
        },
      );
    },
    onSuccess: async () => {
      setDeliveryForm(emptyDelivery(intakeId));
      setEditingDelivery(null);
      setMessage("Entrega salva no plano do artista.");
      setError("");
      await invalidate();
    },
    onError: (reason) =>
      setError(reason instanceof Error ? reason.message : "Não foi possível salvar a entrega."),
  });
  const remove = useMutation({
    mutationFn: ({ resource, id }: { resource: string; id: string }) =>
      artistWorkerRequest(`/api/app/${resource}/${id}?intake_id=${encodeURIComponent(intakeId)}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      setMessage("Item removido.");
      setError("");
      await invalidate();
    },
    onError: (reason) =>
      setError(reason instanceof Error ? reason.message : "Não foi possível remover o item."),
  });

  const deliveryRows = deliveries.data?.data ?? [];
  const quotaRows = quotas.data?.data ?? [];
  const openCount = useMemo(
    () => deliveryRows.filter((row) => row.status !== "delivered").length,
    [deliveryRows],
  );
  const loading = summary.isLoading || quotas.isLoading || deliveries.isLoading;
  if (loading)
    return (
      <div className="unk-program">
        <p>Carregando plano de entregas…</p>
      </div>
    );
  if (summary.error || quotas.error || deliveries.error)
    return (
      <div className="unk-program">
        <p role="alert" className="unk-error">
          {(summary.error || quotas.error || deliveries.error) instanceof Error
            ? (summary.error || quotas.error || deliveries.error)?.message
            : "Não foi possível carregar as entregas."}
        </p>
      </div>
    );
  const data = summary.data!;

  const editQuota = (row: Quota) => {
    setEditingQuota(row.id);
    setQuotaForm({
      ...quotaForm,
      ...row,
      quantity: String(row.quantity),
      delivery_starts_on: row.delivery_starts_on ?? "",
    });
    setActivePanel("quota");
  };
  const editDelivery = (row: Delivery) => {
    setEditingDelivery(row.id);
    setDeliveryForm({
      ...deliveryForm,
      ...row,
      quota_id: row.quota_id ?? "",
      objective: row.briefing?.objective ?? "",
      pilar: row.briefing?.pilar ?? "",
      due_at: row.due_at ?? "",
    });
    setActivePanel("delivery");
  };
  const resetQuota = () => {
    setEditingQuota(null);
    setQuotaForm(emptyQuota(intakeId));
  };
  const resetDelivery = () => {
    setEditingDelivery(null);
    setDeliveryForm(emptyDelivery(intakeId));
  };

  return (
    <div className="unk-program overflow-hidden">
      <div className="-mx-4 -mt-4 mb-6 bg-[radial-gradient(circle_at_top_right,#35446b,transparent_42%),linear-gradient(135deg,#111522,#101218)] px-5 pb-5 pt-6 sm:-mx-8 sm:-mt-8 sm:px-8 sm:pt-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="unk-kicker">OPERAÇÃO DO ARTISTA</p>
            <h2>Entregas & ritmo</h2>
            <p className="max-w-2xl">
              Transforme o plano contratado em uma sequência clara de briefings, produção e
              entregas. O contador considera apenas itens marcados como entregues.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/[.06] px-4 py-3 text-right">
            <p className="text-[10px] uppercase tracking-[.18em] text-slate-400">Ciclo atual</p>
            <strong className="text-xl text-white">{formatDate(data.hoje)}</strong>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {(["overview", "quota", "delivery"] as const).map((panel) => (
            <button
              key={panel}
              type="button"
              aria-pressed={activePanel === panel}
              onClick={() => setActivePanel(panel)}
            >
              {panel === "overview"
                ? "Visão geral"
                : panel === "quota"
                  ? "Nova cota"
                  : "Nova entrega"}
            </button>
          ))}
        </div>
      </div>
      {error && (
        <div role="alert" className="unk-notice unk-error flex items-center gap-2">
          <CircleAlert size={16} />
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="unk-notice flex items-center gap-2">
          <Check size={16} />
          {message}
        </div>
      )}

      {activePanel === "overview" && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/[.04] p-4">
              <p className="text-xs text-slate-400">Cotas ativas</p>
              <strong className="mt-2 block text-3xl text-white">{data.cotas.length}</strong>
              <span className="text-xs text-slate-500">janelas de contrato</span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[.04] p-4">
              <p className="text-xs text-slate-400">Em produção</p>
              <strong className="mt-2 block text-3xl text-white">{openCount}</strong>
              <span className="text-xs text-slate-500">briefings e itens abertos</span>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[.04] p-4">
              <p className="text-xs text-slate-400">Fora da cota</p>
              <strong className="mt-2 block text-3xl text-white">
                {data.extras.entregues + data.extras.em_andamento + data.extras.briefing}
              </strong>
              <span className="text-xs text-slate-500">sinal de escopo extra</span>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="unk-kicker">COBERTURA DO CICLO</p>
                <h3>Cotas contratadas</h3>
              </div>
              <button type="button" onClick={() => setActivePanel("quota")}>
                <Plus size={15} /> Nova cota
              </button>
            </div>
            {!data.cotas.length ? (
              <p className="unk-empty">Nenhuma cota cadastrada para este artista.</p>
            ) : (
              data.cotas.map((quota) => {
                const percent = quota.total_contratado
                  ? Math.min(100, (quota.entregues / quota.total_contratado) * 100)
                  : 0;
                return (
                  <article
                    key={quota.id}
                    className="rounded-2xl border border-white/10 bg-[#171a23] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3>{quota.label}</h3>
                          <span
                            className={`rounded-full border px-2 py-1 text-[10px] ${tone(quota.status)}`}
                          >
                            {rhythmLabel[quota.status]}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {formatDate(quota.starts_on)} — {formatDate(quota.ends_on)} ·{" "}
                          {quota.period === "monthly" ? "por mês" : "ciclo total"}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Editar ${quota.label}`}
                        onClick={() => editQuota(quota)}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                    <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                      <div>
                        <div className="mb-2 flex justify-between text-xs">
                          <span className="text-slate-400">
                            {quota.entregues} entregues de {quota.total_contratado}
                          </span>
                          <span className="text-slate-300">esperado {quota.esperado}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#ff6379] to-[#9ab8ff]"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-2xl font-semibold text-white">{quota.restantes}</p>
                        <p className="text-[10px] uppercase tracking-wider text-slate-500">
                          restantes
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Layers3 size={13} /> {quota.em_briefing} em briefing
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={13} /> {quota.em_andamento} em andamento
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={13} /> início {formatDate(quota.delivery_starts_on)}
                      </span>
                    </div>
                  </article>
                );
              })
            )}
          </div>
          <div className="mt-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="unk-kicker">PLANO DE CONTEÚDO</p>
                <h3>Próximas entregas</h3>
              </div>
              <button type="button" onClick={() => setActivePanel("delivery")}>
                <Plus size={15} /> Nova entrega
              </button>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {deliveryRows.slice(0, 6).map((row) => (
                <DeliveryCard
                  key={row.id}
                  row={row}
                  onEdit={editDelivery}
                  onDelete={() => remove.mutate({ resource: "artist-deliveries", id: row.id })}
                />
              ))}
              {!deliveryRows.length && (
                <p className="unk-empty md:col-span-2">Nenhuma entrega cadastrada no plano.</p>
              )}
            </div>
          </div>
        </>
      )}

      {activePanel === "quota" && (
        <QuotaForm
          form={quotaForm}
          editing={Boolean(editingQuota)}
          busy={saveQuota.isPending}
          setForm={setQuotaForm}
          onSave={() => saveQuota.mutate()}
          onCancel={() => {
            resetQuota();
            setActivePanel("overview");
          }}
        />
      )}
      {activePanel === "delivery" && (
        <DeliveryForm
          form={deliveryForm}
          quotas={quotaRows}
          editing={Boolean(editingDelivery)}
          busy={saveDelivery.isPending}
          setForm={setDeliveryForm}
          onSave={() => saveDelivery.mutate()}
          onCancel={() => {
            resetDelivery();
            setActivePanel("overview");
          }}
        />
      )}

      {activePanel === "overview" && quotaRows.length > 0 && (
        <div className="mt-8 border-t border-white/10 pt-5">
          <p className="unk-kicker">GESTÃO RÁPIDA</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {quotaRows.map((quota) => (
              <div
                key={quota.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 px-3 py-3"
              >
                <span className="truncate text-sm text-slate-300">{quota.label}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Editar ${quota.label}`}
                    onClick={() => editQuota(quota)}
                  >
                    <Save size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Excluir ${quota.label}`}
                    className="unk-danger"
                    onClick={() => remove.mutate({ resource: "artist-quotas", id: quota.id })}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function DeliveryCard({
  row,
  onEdit,
  onDelete,
}: {
  row: Delivery;
  onEdit: (row: Delivery) => void;
  onDelete: () => void;
}) {
  return (
    <article className="rounded-xl border border-white/10 bg-white/[.03] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm">{row.title}</h3>
            <span className="rounded-full bg-white/10 px-2 py-1 text-[10px] text-slate-300">
              {statusLabel[row.status]}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {formats[row.format] ?? row.format}{" "}
            {row.due_at ? `· prazo ${formatDate(row.due_at)}` : "· sem prazo"}
          </p>
        </div>
        <div className="flex gap-1">
          <button type="button" aria-label="Editar entrega" onClick={() => onEdit(row)}>
            <ChevronRight size={15} />
          </button>
          <button
            type="button"
            aria-label="Excluir entrega"
            className="unk-danger"
            onClick={onDelete}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      {row.briefing?.objective && (
        <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-400">
          {row.briefing.objective}
        </p>
      )}
    </article>
  );
}

function QuotaForm({
  form,
  editing,
  busy,
  setForm,
  onSave,
  onCancel,
}: {
  form: ReturnType<typeof emptyQuota>;
  editing: boolean;
  busy: boolean;
  setForm: (form: ReturnType<typeof emptyQuota>) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="unk-kicker">CONFIGURAÇÃO DE ESCOPO</p>
          <h3>{editing ? "Editar cota" : "Nova cota contratada"}</h3>
          <p>Defina a janela e a quantidade de entregas que o time deve acompanhar.</p>
        </div>
        <button type="button" aria-label="Fechar" onClick={onCancel}>
          <X size={17} />
        </button>
      </div>
      <div className="unk-form-grid">
        <label className="unk-full">
          Rótulo
          <input
            required
            maxLength={140}
            value={form.label}
            onChange={(event) => setForm({ ...form, label: event.target.value })}
            placeholder="Entregas de conteúdo — ciclo 01"
          />
        </label>
        <label>
          Tipo
          <select
            value={form.type}
            onChange={(event) => setForm({ ...form, type: event.target.value })}
          >
            <option value="conteudo">Conteúdo</option>
            <option value="documento">Documento</option>
            <option value="reuniao">Reunião</option>
            <option value="ajuste">Ajuste</option>
            <option value="outro">Outro</option>
          </select>
        </label>
        <label>
          Quantidade
          <input
            required
            type="number"
            min="1"
            value={form.quantity}
            onChange={(event) => setForm({ ...form, quantity: event.target.value })}
          />
        </label>
        <label>
          Período
          <select
            value={form.period}
            onChange={(event) =>
              setForm({ ...form, period: event.target.value as "total" | "monthly" })
            }
          >
            <option value="total">Ciclo total</option>
            <option value="monthly">Mensal</option>
          </select>
        </label>
        <label>
          Início do ciclo
          <input
            required
            type="date"
            value={form.starts_on}
            onChange={(event) => setForm({ ...form, starts_on: event.target.value })}
          />
        </label>
        <label>
          Fim do ciclo
          <input
            required
            type="date"
            value={form.ends_on}
            onChange={(event) => setForm({ ...form, ends_on: event.target.value })}
          />
        </label>
        <label>
          Início das entregas
          <input
            type="date"
            value={form.delivery_starts_on}
            onChange={(event) => setForm({ ...form, delivery_starts_on: event.target.value })}
          />
        </label>
        <label className="unk-full">
          Observação
          <textarea
            maxLength={1000}
            value={form.note}
            onChange={(event) => setForm({ ...form, note: event.target.value })}
            placeholder="Distribuição, regras e contexto da cota."
          />
        </label>
      </div>
      <div className="unk-program-toolbar">
        <button type="submit" className="unk-primary" disabled={busy}>
          <Save size={15} />
          {busy ? "Salvando…" : "Salvar cota"}
        </button>
        <button type="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function DeliveryForm({
  form,
  quotas,
  editing,
  busy,
  setForm,
  onSave,
  onCancel,
}: {
  form: ReturnType<typeof emptyDelivery>;
  quotas: Quota[];
  editing: boolean;
  busy: boolean;
  setForm: (form: ReturnType<typeof emptyDelivery>) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="unk-kicker">PLANO EDITORIAL</p>
          <h3>{editing ? "Editar entrega" : "Nova entrega"}</h3>
          <p>Registre o briefing e acompanhe a peça até a entrega final.</p>
        </div>
        <button type="button" aria-label="Fechar" onClick={onCancel}>
          <X size={17} />
        </button>
      </div>
      <div className="unk-form-grid">
        <label className="unk-full">
          Título
          <input
            required
            maxLength={160}
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="Ex.: Quem é LouP"
          />
        </label>
        <label>
          Cota vinculada
          <select
            value={form.quota_id}
            onChange={(event) => setForm({ ...form, quota_id: event.target.value })}
          >
            <option value="">Sem cota</option>
            {quotas.map((quota) => (
              <option key={quota.id} value={quota.id}>
                {quota.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Formato
          <select
            value={form.format}
            onChange={(event) => setForm({ ...form, format: event.target.value })}
          >
            {Object.entries(formats).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select
            value={form.status}
            onChange={(event) =>
              setForm({ ...form, status: event.target.value as Delivery["status"] })
            }
          >
            {Object.entries(statusLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Prazo
          <input
            type="date"
            value={form.due_at}
            onChange={(event) => setForm({ ...form, due_at: event.target.value })}
          />
        </label>
        <label>
          Pilar editorial
          <input
            value={form.pilar}
            onChange={(event) => setForm({ ...form, pilar: event.target.value })}
            placeholder="Conexão, posicionamento…"
          />
        </label>
        <label className="unk-full">
          Objetivo do briefing
          <textarea
            maxLength={1200}
            value={form.objective}
            onChange={(event) => setForm({ ...form, objective: event.target.value })}
            placeholder="O que esta entrega precisa provocar?"
          />
        </label>
        <label className="unk-check unk-full">
          <input
            type="checkbox"
            checked={form.out_of_scope}
            onChange={(event) => setForm({ ...form, out_of_scope: event.target.checked })}
          />
          <span>
            <strong>Fora do escopo contratado</strong>
            <small>Não contabilizar na cota, mas manter como alerta operacional.</small>
          </span>
        </label>
      </div>
      <div className="unk-program-toolbar">
        <button type="submit" className="unk-primary" disabled={busy}>
          <Save size={15} />
          {busy ? "Salvando…" : "Salvar entrega"}
        </button>
        <button type="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
