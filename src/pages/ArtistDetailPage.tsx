/* eslint-disable @typescript-eslint/no-explicit-any -- rodar as migrations e regenerar os tipos do Supabase. */
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Eye, Save } from "lucide-react";
import { supabase } from "../integrations/supabase/client";
import { BrandDossier } from "../components/artistic/BrandDossier";
import { DossierEditor } from "../components/artistic/DossierEditor";
import { ImportDossierJson } from "../components/artistic/ImportDossierJson";
import {
  instagramUrl,
  opportunities,
  questions,
  stages,
  type Answers,
} from "../components/artistic/model";
import {
  emptyDossier,
  normalizeDossier,
  type Dossier,
} from "../lib/artist-program";
import "../styles/artist-program.css";

type IntakeRow = {
  id: string;
  artist_name: string;
  genre: string;
  status: "draft" | "in_progress" | "completed" | "revoked";
  answers: Answers;
  logo_path: string | null;
  logo_name: string | null;
  submitted_at: string | null;
};

const statusLabels: Record<IntakeRow["status"], string> = {
  draft: "Link preparado",
  in_progress: "Em andamento",
  completed: "Recebido",
  revoked: "Link encerrado",
};

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("pt-BR") : "";

export default function ArtistDetailPage({
  intakeId,
  onBack,
}: {
  intakeId: string;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<"answers" | "dossier">("answers");
  const [intake, setIntake] = useState<IntakeRow | null>(null);
  const [doc, setDoc] = useState<Dossier>(() => emptyDossier(""));
  const [revision, setRevision] = useState(0);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const lock = useRef(false);

  const load = useCallback(
    async (replaceDocument: boolean) => {
      const { data: row, error: rowError } = await (supabase as any)
        .from("artist_intakes")
        .select("id,artist_name,genre,status,answers,logo_path,logo_name,submitted_at")
        .eq("id", intakeId)
        .single();
      if (rowError) throw new Error("Não foi possível carregar o pré-cadastro.");
      setIntake(row as IntakeRow);

      const { data: overview, error: overviewError } = await (supabase as any).rpc(
        "unk_admin_artist_overview",
        { p_intake_id: intakeId },
      );
      if (overviewError) throw new Error(overviewError.message);
      const dossier = overview?.dossier ?? null;
      setRevision(dossier?.revision || 0);
      setPublishedAt(dossier?.published_at ?? null);
      if (replaceDocument) {
        setDoc(normalizeDossier(dossier?.document, row.artist_name));
        setDirty(false);
      }
    },
    [intakeId],
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    load(true)
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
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

  const update = <K extends keyof Dossier>(key: K, value: Dossier[K]) => {
    setDoc((current) => ({ ...current, [key]: value }));
    setDirty(true);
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
    await load(false);
    setMessage(
      publish
        ? "Dossiê publicado para o artista com acesso a identidade e diagnóstico."
        : "Rascunho salvo. A versão publicada permanece igual.",
    );
  };

  const unpublish = async () => {
    const { data, error: fault } = await (supabase as any).rpc(
      "unk_unpublish_artist_dossier",
      { p_intake_id: intakeId, p_expected_revision: revision },
    );
    if (fault) throw new Error(fault.message);
    setRevision(data.revision);
    await load(false);
    setMessage("Publicação retirada. O rascunho foi preservado.");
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
      setMessage("Capa carregada. Salve o rascunho ou publique para atualizar o artista.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar a capa.");
    } finally {
      setCoverUploading(false);
    }
  };

  const openLogo = (path: string) =>
    run(async () => {
      const { data, error: fault } = await supabase.storage
        .from("artist-intake-logos")
        .createSignedUrl(path, 60);
      if (fault || !data?.signedUrl) throw new Error("Não foi possível abrir a logo.");
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    });

  const leave = () => {
    if (dirty && !window.confirm("Há alterações não salvas no dossiê. Sair mesmo assim?")) return;
    onBack();
  };

  if (loading) {
    return <div className="management-page artists-management-page"><p role="status">Carregando artista...</p></div>;
  }
  if (!intake) {
    return (
      <div className="management-page artists-management-page">
        <p role="alert">{error || "Pré-cadastro não encontrado."}</p>
        <button type="button" onClick={onBack}>Voltar</button>
      </div>
    );
  }

  const answerText = (id: string) => {
    const value = intake.answers[id];
    if (Array.isArray(value)) return value.join(" · ");
    return value ? String(value) : "";
  };
  const instagram = instagramUrl(String(intake.answers.instagram || ""));
  const candidates = opportunities(intake.answers);

  return (
    <div className="management-page artists-management-page">
      <section className="unk-program" aria-label="Detalhe do artista">
        <button type="button" onClick={leave}>
          <ArrowLeft size={16} /> Todos os artistas
        </button>
        <span className="unk-kicker" style={{ display: "block", marginTop: 18 }}>
          ARTISTA · {statusLabels[intake.status].toUpperCase()}
        </span>
        <h2>{intake.artist_name}</h2>
        <p>
          {intake.genre}
          {intake.submitted_at ? ` · respondido em ${formatDate(intake.submitted_at)}` : ""}
        </p>

        <div className="unk-program-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "answers"} onClick={() => setTab("answers")}>
            Respostas
          </button>
          <button type="button" role="tab" aria-selected={tab === "dossier"} onClick={() => setTab("dossier")}>
            Dossiê{dirty ? " •" : ""}
          </button>
        </div>

        {error && <p role="alert" className="unk-error">{error}</p>}
        {message && <p role="status" className="unk-notice">{message}</p>}

        {tab === "answers" && (
          <>
            <div className="unk-program-toolbar">
              {instagram && (
                <a className="unk-button" href={instagram} target="_blank" rel="noopener noreferrer">
                  Abrir Instagram
                </a>
              )}
              {intake.logo_path && (
                <button type="button" disabled={busy} onClick={() => void openLogo(intake.logo_path!)}>
                  Ver logo atual{intake.logo_name ? ` (${intake.logo_name})` : ""}
                </button>
              )}
            </div>
            {stages.map((stage, stageIndex) => (
              <div className="unk-program-section" key={stage}>
                <h3>{stage}</h3>
                {questions
                  .filter((q) => q.stage === stageIndex && q.type !== "logo")
                  .map((q) => (
                    <div className="unk-entry" key={q.id}>
                      <span className="unk-kicker">{q.title}</span>
                      <p style={{ whiteSpace: "pre-wrap", color: "#eff1ef" }}>
                        {answerText(q.id) || "Ainda não respondeu."}
                      </p>
                    </div>
                  ))}
              </div>
            ))}
            <div className="unk-program-section">
              <h3>Pontos para investigar na conversa</h3>
              <p>Sugestões baseadas nas respostas, para validar em conversa. Não são recomendação automática.</p>
              {candidates.length ? (
                candidates.map((item) => (
                  <div className="unk-entry" key={item.title}>
                    <strong>{item.title}</strong>
                    <p>{item.evidence}</p>
                    <p>{item.question}</p>
                  </div>
                ))
              ) : (
                <p>Nenhum ponto adicional identificado pelas regras atuais.</p>
              )}
            </div>
          </>
        )}

        {tab === "dossier" && (
          <>
            <div className="unk-program-toolbar">
              <div>
                <h3>Documento de marca</h3>
                <p>
                  Revisão {revision} ·{" "}
                  {publishedAt ? `Publicado em ${formatDate(publishedAt)}` : "Ainda não publicado"}
                </p>
              </div>
              <button type="button" onClick={() => setPreview(!preview)}>
                <Eye size={16} />
                {preview ? "Voltar à edição" : "Prévia do artista"}
              </button>
            </div>
            <p className="unk-notice">
              Rascunhos são privados. Publicar disponibiliza uma cópia desta versão para o artista
              que tenha o módulo Identidade &amp; diagnóstico.
            </p>
            {preview ? (
              <div className="unk-preview unk-preview-fit">
                <BrandDossier document={doc} compact />
              </div>
            ) : (
              <>
                <ImportDossierJson
                  artistName={intake.artist_name}
                  onImport={(next) => {
                    setDoc(next);
                    setDirty(true);
                    setMessage("JSON importado para o editor. Revise e salve o rascunho.");
                  }}
                />
                <DossierEditor
                  value={doc}
                  onChange={update}
                  onCoverUpload={uploadCover}
                  coverUploading={coverUploading}
                />
              </>
            )}
            <div className="unk-program-toolbar">
              <button type="button" disabled={busy} onClick={() => void run(() => save(false))}>
                <Save size={16} /> Salvar rascunho
              </button>
              <button type="button" disabled={busy} className="unk-primary" onClick={() => void run(() => save(true))}>
                <Check size={16} /> Publicar esta versão
              </button>
              {publishedAt && (
                <button type="button" disabled={busy} className="unk-danger" onClick={() => void run(unpublish)}>
                  Retirar publicação
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
