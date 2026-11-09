/* eslint-disable @typescript-eslint/no-explicit-any -- Run the migration and regenerate Supabase types. */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  RefreshCw,
  Save,
  Eye,
  Plus,
  Trash2,
  Check,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import ArtistWorkspaceAdmin from "./ArtistWorkspaceAdmin";
import { BrandDossier } from "./BrandDossier";
import {
  emptyDossier,
  modulesFrom,
  normalizeDossier,
  PORTAL_MODULES,
  type ArtistContract,
  type Dossier,
  type PortalModule,
} from "@/lib/artist-program";
import "@/styles/artist-program.css";

type Proposal = {
  id: string;
  title: string;
  status: string;
  total: number;
  accepted_at: string | null;
  scope: {
    portal_modules?: unknown;
    duration_days?: number;
    activation_amount?: number;
  };
};
type Overview = {
  legacy_projects: {
    id: string;
    title: string;
    start_date: string | null;
    artist_user_id: string | null;
    paid: number;
  }[];
  proposals: Proposal[];
  contracts: ArtistContract[];
  dossier: {
    document: Dossier;
    revision: number;
    published_at: string | null;
  } | null;
  accounts: { id: string; label: string }[];
  artist_user_id: string | null;
};
const day = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
const date = (v: string | null) =>
  v
    ? new Date(`${v.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR")
    : "Sem prazo";
const money = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    v,
  );

export function ModuleSelector({
  value,
  onChange,
}: {
  value: PortalModule[];
  onChange: (modules: PortalModule[]) => void;
}) {
  return (
    <div className="unk-module-grid">
      {PORTAL_MODULES.map((m) => (
        <label key={m.key} className="unk-check">
          <input
            type="checkbox"
            checked={value.includes(m.key)}
            onChange={(e) =>
              onChange(
                e.target.checked
                  ? [...value, m.key]
                  : value.filter((v) => v !== m.key),
              )
            }
          />
          <span>
            <strong>{m.label}</strong>
            <small>{m.detail}</small>
          </span>
        </label>
      ))}
    </div>
  );
}

export default function ArtistProgramAdmin({
  intakeId,
  artistName,
  initialTab = "flow",
  activeTab,
  hideTabs = false,
}: {
  intakeId: string;
  artistName: string;
  initialTab?: "flow" | "dossier" | "workspace";
  activeTab?: "flow" | "dossier" | "workspace";
  hideTabs?: boolean;
}) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [tab, setTab] = useState<"flow" | "dossier" | "workspace">(initialTab);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [proposalId, setProposalId] = useState("");
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [startsOn, setStartsOn] = useState(day);
  const [paidAt, setPaidAt] = useState(day);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("PIX");
  const [reference, setReference] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [reason, setReason] = useState("");
  const [legacyId, setLegacyId] = useState("");
  const [legacyDays, setLegacyDays] = useState(30);
  const [legacyModules, setLegacyModules] = useState<PortalModule[]>([]);
  const [legacyConfirmed, setLegacyConfirmed] = useState(false);
  const [rosterModules, setRosterModules] = useState<PortalModule[]>([]);
  const [doc, setDoc] = useState<Dossier>(() => emptyDossier(artistName));
  const [revision, setRevision] = useState(0);
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  useEffect(() => {
    if (activeTab) setTab(activeTab);
  }, [activeTab]);
  const load = useCallback(
    async (replaceDocument = false) => {
      const { data, error: fault } = await (supabase as any).rpc(
        "unk_admin_artist_overview",
        { p_intake_id: intakeId },
      );
      if (fault) throw new Error(fault.message);
      const next = data as Overview;
      setOverview(next);
      setUserId((current) => current || next.artist_user_id || "");
      setProposalId(
        (current) =>
          current ||
          next.proposals.find(
            (p) =>
              p.status === "Aceita" &&
              !next.contracts.some((c) => c.proposal_id === p.id),
          )?.id ||
          "",
      );
      if (replaceDocument) {
        setDoc(normalizeDossier(next.dossier?.document, artistName));
        setRevision(next.dossier?.revision || 0);
        setDirty(false);
      }
    },
    [intakeId, artistName],
  );
  useEffect(() => {
    void load(true).catch((e) => setError(e.message));
  }, [load]);
  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  const run = async (action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível concluir.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const proposal = overview?.proposals.find((p) => p.id === proposalId);
  const candidates =
    overview?.proposals.filter(
      (p) =>
        p.status === "Aceita" &&
        !overview.contracts.some((c) => c.proposal_id === p.id),
    ) || [];
  const modules = modulesFrom(proposal?.scope?.portal_modules);
  const duration = Number(proposal?.scope?.duration_days || 0);
  const activate = async () => {
    if (!proposal || !confirmed)
      throw new Error("Confirme a conferência do pagamento.");
    if (!modules.length || !duration)
      throw new Error(
        "A proposta precisa informar módulos e duração. Prepare uma nova versão para aceite.",
      );
    const args = {
      p_proposal_id: proposal.id,
      p_artist_user_id: userId || null,
      p_starts_on: startsOn,
      p_paid_amount: Number(amount),
      p_paid_at: paidAt,
      p_payment_method: method,
      p_payment_reference: reference.trim(),
    };
    if (userId) {
      const { error: fault } = await (supabase as any).rpc(
        "unk_activate_artist_contract",
        args,
      );
      if (fault) throw new Error(fault.message);
    } else {
      const { data, error: fault } = await supabase.functions.invoke(
        "unk-activate-artist",
        { body: { ...args, email: email.trim(), password } },
      );
      if (fault || data?.error) {
        let detail = data?.error;
        if (!detail && fault?.context instanceof Response) {
          try {
            const response = await fault.context.json();
            detail = response.error;
          } catch {
            /* Keep the fallback message. */
          }
        }
        throw new Error(
          detail || "Não foi possível criar a conta e ativar o contrato.",
        );
      }
    }
    setPassword("");
    setConfirmed(false);
    setProposalId("");
    setAmount("");
    await load();
    setMessage(
      "Pagamento confirmado. Conta vinculada e contrato ativado com os módulos acordados.",
    );
  };
  const manage = async (contract: ArtistContract, action: string) => {
    if (reason.trim().length < 5)
      throw new Error(
        "Descreva o motivo da alteração com pelo menos 5 caracteres.",
      );
    const { error: fault } = await (supabase as any).rpc(
      "unk_manage_artist_contract",
      {
        p_contract_id: contract.id,
        p_action: action,
        p_modules: rosterModules,
        p_reason: reason.trim(),
      },
    );
    if (fault) throw new Error(fault.message);
    await load();
    setReason("");
    setMessage("Vínculo atualizado. O histórico foi preservado.");
  };
  const save = async (publish: boolean) => {
    const { data, error: fault } = await (supabase as any).rpc(
      "unk_save_artist_dossier",
      {
        p_intake_id: intakeId,
        p_document: doc,
        p_publish: publish,
        p_expected_revision: revision,
      },
    );
    if (fault) throw new Error(fault.message);
    setRevision(data.revision);
    setDirty(false);
    await load();
    setMessage(
      publish
        ? "Dossiê publicado para o artista com acesso a identidade e diagnóstico."
        : "Rascunho salvo. A versão publicada permanece igual.",
    );
  };
  const update = <K extends keyof Dossier>(key: K, value: Dossier[K]) => {
    setDoc((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };
  const uploadCover = async (file: File) => {
    const extensions: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };
    const extension = extensions[file.type];
    if (!extension) {
      setError("Escolha uma imagem JPG, PNG ou WebP.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("A imagem deve ter no máximo 8 MB.");
      return;
    }
    setCoverUploading(true);
    setError("");
    setMessage("");
    try {
      const path = `${intakeId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("unk-artist-brand-covers")
        .upload(path, file, {
          cacheControl: "31536000",
          contentType: file.type,
          upsert: false,
        });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage
        .from("unk-artist-brand-covers")
        .getPublicUrl(path);
      update("coverUrl", data.publicUrl);
      setMessage("Capa carregada. Salve o rascunho ou publique a versão para atualizar o artista.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar a capa.");
    } finally {
      setCoverUploading(false);
    }
  };
  const active = overview?.contracts.some(
    (c) =>
      c.status === "active" &&
      c.starts_on <= day() &&
      (!c.ends_on || c.ends_on >= day()),
  );
  return (
    <section
      className="unk-program"
      aria-label="Gestão do vínculo e dossiê do artista"
    >
      <span className="unk-kicker">UNK / RELACIONAMENTO ARTÍSTICO</span>
      <h2>Uma jornada. Cada etapa no seu lugar.</h2>
      <p>
        Proposta aceita → pagamento conferido → conta e serviços liberados →
        encerramento ou nova contratação.
      </p>
      {!hideTabs && <div
        className="unk-program-tabs"
        role="tablist"
        aria-label="Gestão do artista"
      >
        <button
          role="tab"
          aria-selected={tab === "flow"}
          onClick={() => setTab("flow")}
        >
          Contrato & acessos
        </button>
        <button
          role="tab"
          aria-selected={tab === "dossier"}
          onClick={() => setTab("dossier")}
        >
          Branding & diagnóstico {dirty && "· não salvo"}
        </button>
        <button
          role="tab"
          aria-selected={tab === "workspace"}
          onClick={() => setTab("workspace")}
        >
          Conteúdo do portal
        </button>
        <button
          disabled={busy}
          aria-label="Atualizar situação da contratação"
          onClick={() => void run(() => load())}
        >
          <RefreshCw size={16} />
        </button>
      </div>}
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
      {!overview && !error && <p role="status">Carregando vínculo…</p>}
      {tab === "flow" && overview && (
        <>
          <ol className="unk-stage-list">
            <li data-done>01 / Pré-cadastro</li>
            <li data-done={overview.proposals.length > 0}>02 / Proposta</li>
            <li
              data-done={overview.proposals.some((p) => p.status === "Aceita")}
            >
              03 / Aceite
            </li>
            <li data-done={overview.contracts.length > 0}>04 / Pagamento</li>
            <li data-done={active}>05 / Portal ativo</li>
          </ol>
          <h3>Propostas deste artista</h3>
          {!overview.proposals.length && (
            <p>
              Use “Criar proposta” neste pré-cadastro para definir serviços,
              valores, dias e módulos do portal.
            </p>
          )}
          {overview.proposals.map((p) => (
            <div className="unk-entry" key={p.id}>
              <div>
                <strong>{p.title}</strong>{" "}
                <span className="unk-contract-badge">{p.status}</span>
              </div>
              <p>
                {money(p.total)} ·{" "}
                {p.scope.duration_days || "Prazo não definido"} dias ·{" "}
                {modulesFrom(p.scope.portal_modules)
                  .map((k) => PORTAL_MODULES.find((m) => m.key === k)?.label)
                  .join(", ") || "Módulos não definidos"}
              </p>
            </div>
          ))}
          {candidates.length > 0 && (
            <form
              className="unk-program-section"
              onSubmit={(e) => {
                e.preventDefault();
                void run(activate);
              }}
            >
              <h3>Conferir pagamento e liberar o portal</h3>
              <p>
                A liberação usa exatamente os módulos e a duração da proposta
                aceita. Pagamentos são conferidos manualmente pela UNK.
              </p>
              <div className="unk-form-grid">
                <label className="unk-full">
                  Proposta aceita
                  <select
                    required
                    value={proposalId}
                    onChange={(e) => {
                      setProposalId(e.target.value);
                      setConfirmed(false);
                    }}
                  >
                    <option value="">Selecione</option>
                    {candidates.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} · {money(p.total)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="unk-full">
                  Conta do artista
                  <select
                    value={userId}
                    disabled={Boolean(overview.artist_user_id)}
                    onChange={(e) => setUserId(e.target.value)}
                  >
                    <option value="">Criar conta após conferência</option>
                    {overview.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </label>
                {!userId && (
                  <>
                    <label>
                      E-mail de acesso
                      <input
                        type="email"
                        required
                        autoComplete="off"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </label>
                    <label>
                      Senha inicial
                      <input
                        type="password"
                        required
                        minLength={12}
                        maxLength={72}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </label>
                  </>
                )}
                <label>
                  Início da vigência
                  <input
                    type="date"
                    required
                    value={startsOn}
                    onChange={(e) => setStartsOn(e.target.value)}
                  />
                </label>
                <label>
                  Data do pagamento
                  <input
                    type="date"
                    required
                    max={day()}
                    value={paidAt}
                    onChange={(e) => setPaidAt(e.target.value)}
                  />
                </label>
                <label>
                  Valor efetivamente recebido
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0.01"
                    max={proposal?.total || undefined}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </label>
                <label>
                  Forma de pagamento
                  <input
                    required
                    maxLength={80}
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                  />
                </label>
                <label className="unk-full">
                  Referência da conferência / identificação do comprovante
                  <input
                    required
                    maxLength={500}
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                  />
                </label>
              </div>
              {proposal && (
                <p className="unk-notice">
                  Vigência: {duration} dias. Entrada mínima acordada:{" "}
                  {money(
                    Number(proposal.scope.activation_amount ?? proposal.total),
                  )}
                  . Acesso:{" "}
                  {modules
                    .map((k) => PORTAL_MODULES.find((m) => m.key === k)?.label)
                    .join(" · ") || "Não configurado"}
                  .
                </p>
              )}
              <label className="unk-check">
                <input
                  type="checkbox"
                  required
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                <span>
                  Conferi o recebimento e os dados da conta. Este registro
                  libera o acesso contratado.
                </span>
              </label>
              <div className="unk-program-toolbar">
                <button
                  className="unk-primary"
                  disabled={busy || !confirmed || !proposalId}
                >
                  <ShieldCheck size={17} />
                  Confirmar e ativar
                </button>
              </div>
            </form>
          )}
          {(overview.legacy_projects || []).length > 0 && (
            <section className="unk-program-section">
              <h3>Projetos anteriores a esta atualização</h3>
              <p>
                Importe o vínculo já pago para usar as novas permissões. Nenhum
                pagamento será lançado novamente. O prazo parte da data original
                de início.
              </p>
              <div className="unk-form-grid">
                <label>
                  Projeto existente
                  <select
                    value={legacyId}
                    onChange={(e) => setLegacyId(e.target.value)}
                  >
                    <option value="">Selecione</option>
                    {overview.legacy_projects.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title} · início {date(j.start_date)} · recebido{" "}
                        {money(j.paid)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Duração originalmente acordada (dias)
                  <input
                    type="number"
                    min={1}
                    max={3660}
                    value={legacyDays}
                    onChange={(e) => setLegacyDays(Number(e.target.value))}
                  />
                </label>
              </div>
              <p>Módulos originalmente contratados:</p>
              <ModuleSelector
                value={legacyModules}
                onChange={setLegacyModules}
              />
              <label style={{ marginTop: 16 }}>
                Justificativa da importação
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <label className="unk-check" style={{ marginTop: 16 }}>
                <input
                  type="checkbox"
                  checked={legacyConfirmed}
                  onChange={(e) => setLegacyConfirmed(e.target.checked)}
                />
                <span>
                  Conferi o aceite, a duração, os serviços e o recebimento
                  registrados no projeto anterior.
                </span>
              </label>
              <div className="unk-program-toolbar">
                <button
                  type="button"
                  disabled={
                    busy ||
                    !legacyConfirmed ||
                    !legacyId ||
                    !legacyModules.length
                  }
                  onClick={() =>
                    void run(async () => {
                      const { error: fault } = await (supabase as any).rpc(
                        "unk_adopt_paid_artist_project",
                        {
                          p_project_id: legacyId,
                          p_modules: legacyModules,
                          p_duration_days: legacyDays,
                          p_reason: reason,
                        },
                      );
                      if (fault) throw new Error(fault.message);
                      await load();
                      setLegacyConfirmed(false);
                      setMessage(
                        "Vínculo importado. Pagamentos anteriores foram preservados.",
                      );
                    })
                  }
                >
                  Importar vínculo já pago
                </button>
              </div>
            </section>
          )}
          <div className="unk-program-section">
            <h3>Vigência & histórico</h3>
            <p>
              O prazo termina ao final do último dia, no horário de Brasília.
              Sem renovação, o portal bloqueia o acesso automaticamente.
            </p>
            {overview.contracts.map((c) => (
              <div className="unk-entry" key={c.id}>
                <div>
                  <strong>
                    {c.kind === "roster"
                      ? "Artista fixo UNK"
                      : "Projeto contratado"}
                  </strong>{" "}
                  <span className="unk-contract-badge">
                    {c.status === "active" && c.ends_on && c.ends_on < day()
                      ? "Encerrado por prazo"
                      : c.status === "active" && c.starts_on > day()
                        ? "Agendado"
                        : {
                            active: "Ativo",
                            suspended: "Suspenso",
                            closed: "Encerrado",
                          }[c.status]}
                  </span>
                </div>
                <p>
                  {date(c.starts_on)} → {date(c.ends_on)}
                  <br />
                  {modulesFrom(c.modules)
                    .map((k) => PORTAL_MODULES.find((m) => m.key === k)?.label)
                    .join(" · ")}
                  <br />
                  Recebido na ativação: {money(c.paid_amount)} /{" "}
                  {money(c.total)}
                </p>
                {c.status !== "closed" && (
                  <div className="unk-program-toolbar">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void run(() =>
                          manage(
                            c,
                            c.status === "suspended" ? "resume" : "suspend",
                          ),
                        )
                      }
                    >
                      {c.status === "suspended" ? "Retomar" : "Suspender"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className="unk-danger"
                      onClick={() => {
                        if (
                          window.confirm(
                            "Encerrar este vínculo e revogar seu acesso? O histórico será mantido.",
                          )
                        )
                          void run(() => manage(c, "close"));
                      }}
                    >
                      Encerrar vínculo
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Converter este vínculo para artista fixo UNK com os módulos selecionados abaixo e sem data final?",
                          )
                        )
                          void run(() => manage(c, "roster"));
                      }}
                    >
                      Tornar artista fixo
                    </button>
                  </div>
                )}
              </div>
            ))}
            {overview.contracts.length > 0 && (
              <>
                <label>
                  Motivo da alteração
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Registre o acordo que motivou a mudança"
                  />
                </label>
                <p>
                  Módulos para conversão em artista fixo (selecione antes de
                  converter):
                </p>
                <ModuleSelector
                  value={rosterModules}
                  onChange={setRosterModules}
                />
                <p className="unk-notice">
                  Renovação: crie uma nova proposta neste pré-cadastro. A conta
                  e o dossiê são preservados; o novo aceite e o pagamento geram
                  outro período no histórico.
                </p>
              </>
            )}
          </div>
        </>
      )}
      {tab === "workspace" && overview && (
        <ArtistWorkspaceAdmin
          intakeId={intakeId}
          artistUserId={overview.artist_user_id}
          modules={modulesFrom(
            overview.contracts
              .filter((c) => c.status === "active")
              .flatMap((c) => c.modules),
          )}
        />
      )}
      {tab === "dossier" && overview && (
        <>
          <div className="unk-program-toolbar">
            <div>
              <h3>Documento de marca</h3>
              <p>
                Revisão {revision} ·{" "}
                {overview.dossier?.published_at
                  ? `Publicado em ${date(overview.dossier.published_at)}`
                  : "Ainda não publicado"}
              </p>
            </div>
            <button type="button" onClick={() => setPreview(!preview)}>
              <Eye size={16} />
              {preview ? "Voltar à edição" : "Prévia do artista"}
            </button>
          </div>
          <p className="unk-notice">
            Rascunhos são privados. Publicar disponibiliza uma cópia desta
            versão para o artista que tenha o módulo Identidade & diagnóstico.
          </p>
          {preview ? (
            <div className="unk-preview unk-preview-fit">
              <BrandDossier document={doc} compact />
            </div>
          ) : (
            <DossierEditor
              value={doc}
              onChange={update}
              onCoverUpload={uploadCover}
              coverUploading={coverUploading}
            />
          )}
          <div className="unk-program-toolbar">
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(() => save(false))}
            >
              <Save size={16} />
              Salvar rascunho
            </button>
            <button
              type="button"
              disabled={busy}
              className="unk-primary"
              onClick={() => void run(() => save(true))}
            >
              <Check size={16} />
              Publicar esta versão
            </button>
            {overview.dossier?.published_at && (
              <button
                type="button"
                disabled={busy}
                className="unk-danger"
                onClick={() =>
                  void run(async () => {
                    const { data, error: fault } = await (supabase as any).rpc(
                      "unk_unpublish_artist_dossier",
                      { p_intake_id: intakeId, p_expected_revision: revision },
                    );
                    if (fault) throw new Error(fault.message);
                    setRevision(data.revision);
                    await load();
                    setMessage(
                      "Publicação retirada. O rascunho foi preservado.",
                    );
                  })
                }
              >
                Retirar publicação
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function DossierEditor({
  value: d,
  onChange,
  onCoverUpload,
  coverUploading,
}: {
  value: Dossier;
  onChange: <K extends keyof Dossier>(key: K, value: Dossier[K]) => void;
  onCoverUpload: (file: File) => Promise<void>;
  coverUploading: boolean;
}) {
  const field = (
    key: keyof Pick<
      Dossier,
      | "artistName"
      | "subtitle"
      | "city"
      | "genre"
      | "summary"
      | "story"
      | "positioning"
      | "audience"
      | "promise"
      | "personality"
      | "tone"
      | "visualDirection"
      | "avoid"
    >,
    label: string,
    long = true,
  ) => (
    <label key={key} className={long ? "unk-full" : ""}>
      {label}
      {long ? (
        <textarea
          value={d[key]}
          onChange={(e) => onChange(key, e.target.value)}
        />
      ) : (
        <input
          type="text"
          value={d[key]}
          onChange={(e) => onChange(key, e.target.value)}
        />
      )}
    </label>
  );
  const collection = (
    key: "socialAudit" | "storyChapters" | "channels" | "contentPlan" | "roadmap" | "metrics",
    title: string,
    fields: { key: string; label: string }[],
    blank: Record<string, string>,
  ) => {
    const rows = d[key] as Record<string, string>[];
    const setRow = (index: number, fieldName: string, text: string) =>
      onChange(key, rows.map((row, i) => i === index ? { ...row, [fieldName]: text } : row) as never);
    return (
      <div className="unk-program-section" key={key}>
        <h3>{title}</h3>
        {rows.map((row, index) => (
          <div className="unk-entry" key={index}>
            <div className="unk-form-grid">
              {fields.map((f) => <label key={f.key}>{f.label}<textarea rows={f.key === fields[0]?.key ? 2 : 3} value={row[f.key] || ""} onChange={(e) => setRow(index, f.key, e.target.value)} /></label>)}
            </div>
            <Remove label={title.toLowerCase()} onClick={() => onChange(key, rows.filter((_, i) => i !== index) as never)} />
          </div>
        ))}
        <Add label={`Adicionar ${title.toLowerCase()}`} onClick={() => onChange(key, [...rows, blank] as never)} />
      </div>
    );
  };
  return (
    <div>
      <section className="unk-program-section unk-cover-upload">
        <h3>Capa do documento</h3>
        <p>Envie uma imagem JPG, PNG ou WebP de até 8 MB.</p>
        <label htmlFor="branding-cover-file">Selecionar imagem
          <input
            id="branding-cover-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={coverUploading}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void onCoverUpload(file);
            }}
          />
        </label>
        {coverUploading && <p role="status">Enviando imagem…</p>}
        {d.coverUrl && (
          <img className="unk-cover-upload-preview" src={d.coverUrl} alt="Prévia da capa do documento" />
        )}
      </section>
      <div className="unk-form-grid">
        {field("artistName", "Nome artístico", false)}
        {field("subtitle", "Título editorial", false)}
        {field("city", "Cidade / base", false)}
        {field("genre", "Universo musical", false)}
        {field("summary", "Síntese estratégica")}
        {field("story", "História e trajetória")}
        {field("positioning", "Posicionamento")}
        {field("audience", "Público e conexão")}
        {field("promise", "Promessa da marca")}
        {field("personality", "Personalidade e valores")}
        {field("tone", "Tom de voz")}
        {field(
          "visualDirection",
          "Direção visual: tipografia, fotografia, símbolos e composição",
        )}
        {field("avoid", "Limites: o que preservar e o que evitar")}
      </div>
      <div className="unk-program-section">
        <h3>Paleta de cores</h3>
        {d.palette.map((item, i) => (
          <div className="unk-entry" key={i}>
            <div className="unk-form-grid">
              <label>
                Nome
                <input
                  value={item.name}
                  onChange={(e) =>
                    onChange(
                      "palette",
                      d.palette.map((v, n) =>
                        n === i ? { ...v, name: e.target.value } : v,
                      ),
                    )
                  }
                />
              </label>
              <label>
                Cor hexadecimal
                <input
                  value={item.hex}
                  pattern="#[0-9a-fA-F]{6}"
                  onChange={(e) =>
                    onChange(
                      "palette",
                      d.palette.map((v, n) =>
                        n === i ? { ...v, hex: e.target.value } : v,
                      ),
                    )
                  }
                />
              </label>
            </div>
            <Remove
              label="cor"
              onClick={() =>
                onChange(
                  "palette",
                  d.palette.filter((_, n) => n !== i),
                )
              }
            />
          </div>
        ))}
        <Add
          label="Adicionar cor"
          onClick={() =>
            onChange("palette", [...d.palette, { name: "", hex: "#ff6379" }])
          }
        />
      </div>
      <div className="unk-program-section">
        <h3>Diagnóstico e melhorias</h3>
        {d.diagnosis.map((item, i) => (
          <div className="unk-entry" key={i}>
            <label>
              Área analisada
              <input
                value={item.title}
                onChange={(e) =>
                  onChange(
                    "diagnosis",
                    d.diagnosis.map((v, n) =>
                      n === i ? { ...v, title: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <div className="unk-form-grid">
              <label>
                Cenário atual
                <textarea
                  value={item.current}
                  onChange={(e) =>
                    onChange(
                      "diagnosis",
                      d.diagnosis.map((v, n) =>
                        n === i ? { ...v, current: e.target.value } : v,
                      ),
                    )
                  }
                />
              </label>
              <label>
                Recomendação
                <textarea
                  value={item.recommendation}
                  onChange={(e) =>
                    onChange(
                      "diagnosis",
                      d.diagnosis.map((v, n) =>
                        n === i ? { ...v, recommendation: e.target.value } : v,
                      ),
                    )
                  }
                />
              </label>
            </div>
            <label>
              Prioridade
              <select
                value={item.priority}
                onChange={(e) =>
                  onChange(
                    "diagnosis",
                    d.diagnosis.map((v, n) =>
                      n === i
                        ? {
                            ...v,
                            priority: e.target.value as
                              "alta" | "média" | "baixa",
                          }
                        : v,
                    ),
                  )
                }
              >
                <option>alta</option>
                <option>média</option>
                <option>baixa</option>
              </select>
            </label>
            <Remove
              label="diagnóstico"
              onClick={() =>
                onChange(
                  "diagnosis",
                  d.diagnosis.filter((_, n) => n !== i),
                )
              }
            />
          </div>
        ))}
        <Add
          label="Adicionar área de diagnóstico"
          onClick={() =>
            onChange("diagnosis", [
              ...d.diagnosis,
              { title: "", current: "", recommendation: "", priority: "média" },
            ])
          }
        />
      </div>
      <div className="unk-program-section">
        <h3>Bios e textos prontos</h3>
        {d.bios.map((item, i) => (
          <div className="unk-entry" key={i}>
            <label>
              Versão / finalidade
              <input
                placeholder="Ex.: Instagram, bio curta ou presskit"
                value={item.title}
                onChange={(e) =>
                  onChange(
                    "bios",
                    d.bios.map((v, n) =>
                      n === i ? { ...v, title: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <label>
              Texto
              <textarea
                rows={5}
                value={item.text}
                onChange={(e) =>
                  onChange(
                    "bios",
                    d.bios.map((v, n) =>
                      n === i ? { ...v, text: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <small>{item.text.length} caracteres</small>
            <Remove
              label="bio"
              onClick={() =>
                onChange(
                  "bios",
                  d.bios.filter((_, n) => n !== i),
                )
              }
            />
          </div>
        ))}
        <Add
          label="Adicionar versão de bio"
          onClick={() => onChange("bios", [...d.bios, { title: "", text: "" }])}
        />
      </div>
      <div className="unk-program-section">
        <h3>Plano de ação</h3>
        {d.actions.map((item, i) => (
          <div className="unk-entry" key={i}>
            <label>
              Próximo movimento
              <input
                value={item.title}
                onChange={(e) =>
                  onChange(
                    "actions",
                    d.actions.map((v, n) =>
                      n === i ? { ...v, title: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <label>
              Como executar
              <textarea
                value={item.description}
                onChange={(e) =>
                  onChange(
                    "actions",
                    d.actions.map((v, n) =>
                      n === i ? { ...v, description: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <div className="unk-form-grid">
              <label>
                Responsável
                <input
                  value={item.owner}
                  onChange={(e) =>
                    onChange(
                      "actions",
                      d.actions.map((v, n) =>
                        n === i ? { ...v, owner: e.target.value } : v,
                      ),
                    )
                  }
                />
              </label>
              <label>
                Prazo
                <input
                  type="date"
                  value={item.due}
                  onChange={(e) =>
                    onChange(
                      "actions",
                      d.actions.map((v, n) =>
                        n === i ? { ...v, due: e.target.value } : v,
                      ),
                    )
                  }
                />
              </label>
            </div>
            <Remove
              label="ação"
              onClick={() =>
                onChange(
                  "actions",
                  d.actions.filter((_, n) => n !== i),
                )
              }
            />
          </div>
        ))}
        <Add
          label="Adicionar ação"
          onClick={() =>
            onChange("actions", [
              ...d.actions,
              { title: "", description: "", owner: "", due: "" },
            ])
          }
        />
      </div>
      {collection("socialAudit", "Auditoria de conteúdo", [{key:"piece",label:"Peça analisada"},{key:"metrics",label:"Números e evidências"},{key:"interpretation",label:"Leitura estratégica"},{key:"test",label:"Próximo teste"}], {piece:"",metrics:"",interpretation:"",test:""})}
      {collection("storyChapters", "Storytelling / capítulos", [{key:"title",label:"Capítulo"},{key:"show",label:"O que mostrar"},{key:"audienceGets",label:"O que o público ganha"}], {title:"",show:"",audienceGets:""})}
      {collection("channels", "Estratégia por canal", [{key:"channel",label:"Canal"},{key:"changes",label:"Ajustes"},{key:"role",label:"Papel na jornada"}], {channel:"",changes:"",role:""})}
      {collection("contentPlan", "Primeiro ciclo de conteúdo", [{key:"day",label:"Dia / data"},{key:"theme",label:"Tema"},{key:"format",label:"Formato e gancho"},{key:"objective",label:"Objetivo e chamada"}], {day:"",theme:"",format:"",objective:""})}
      {collection("roadmap", "Evolução por fases", [{key:"phase",label:"Fase / período"},{key:"deliverables",label:"Entregas"},{key:"owners",label:"Responsáveis"}], {phase:"",deliverables:"",owners:""})}
      {collection("metrics", "Metas e indicadores", [{key:"name",label:"Indicador"},{key:"method",label:"Como medir"},{key:"target",label:"Meta"}], {name:"",method:"",target:""})}
      <div className="unk-program-section"><h3>Ritmo de trabalho e limites</h3>
        <label>Gestão e acompanhamento<textarea value={d.strategyNotes?.management || ""} onChange={(e) => onChange("strategyNotes", {...d.strategyNotes, management:e.target.value})} /></label>
        <label>Rotina semanal do artista e da equipe<textarea value={d.strategyNotes?.weeklyRoutine || ""} onChange={(e) => onChange("strategyNotes", {...d.strategyNotes, weeklyRoutine:e.target.value})} /></label>
        <label>Fora do escopo / condições<textarea value={d.strategyNotes?.scopeLimits || ""} onChange={(e) => onChange("strategyNotes", {...d.strategyNotes, scopeLimits:e.target.value})} /></label>
      </div>
      <div className="unk-program-section">
        <h3>Links & materiais de referência</h3>
        {d.links.map((item, i) => (
          <div className="unk-entry" key={i}>
            <label>
              Título
              <input
                value={item.label}
                onChange={(e) =>
                  onChange(
                    "links",
                    d.links.map((v, n) =>
                      n === i ? { ...v, label: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <label>
              URL
              <input
                type="url"
                value={item.url}
                onChange={(e) =>
                  onChange(
                    "links",
                    d.links.map((v, n) =>
                      n === i ? { ...v, url: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <label>
              Orientação de uso
              <input
                value={item.note}
                onChange={(e) =>
                  onChange(
                    "links",
                    d.links.map((v, n) =>
                      n === i ? { ...v, note: e.target.value } : v,
                    ),
                  )
                }
              />
            </label>
            <Remove
              label="link"
              onClick={() =>
                onChange(
                  "links",
                  d.links.filter((_, n) => n !== i),
                )
              }
            />
          </div>
        ))}
        <Add
          label="Adicionar link"
          onClick={() =>
            onChange("links", [...d.links, { label: "", url: "", note: "" }])
          }
        />
      </div>
    </div>
  );
}
function Add({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}>
      <Plus size={15} />
      {label}
    </button>
  );
}
function Remove({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="unk-danger" onClick={onClick}>
      <Trash2 size={15} />
      Remover {label}
    </button>
  );
}
