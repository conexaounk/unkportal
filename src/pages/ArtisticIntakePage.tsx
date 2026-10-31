/* eslint-disable @typescript-eslint/no-explicit-any -- Apply the included migration and regenerate Supabase types. */
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, FileUp, Loader2 } from "lucide-react";
import { supabase } from "../integrations/supabase/client";
import {
  PageHeader,
  LoadingState,
  Fold,
  ReadableContent,
} from "../components/artistic/PremiumUI";
import { VisualChoice } from "../components/artistic/intake/VisualChoice";
import {
  instagramUrl,
  questions,
  questionValid,
  stages,
  type Answers,
} from "../components/artistic/intake/model";
import "../styles/artistic-intake.css";
type Intake = {
  id: string;
  artist_name: string;
  genre: string;
  answers: Answers;
  status: string;
  logo_path: string | null;
  logo_name: string | null;
  consent_at: string | null;
};
export default function ArtisticIntakePage() {
  const { token } = useParams();
  const [intake, setIntake] = useState<Intake | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(-1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [logoPath, setLogoPath] = useState<string | null>(null);
  const [logoName, setLogoName] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [done, setDone] = useState(false);
  const [saveLabel, setSaveLabel] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const locked = useRef(false);
  const activeToken = useRef(token);
  activeToken.current = token;
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    setIntake(null);
    setStep(-1);
    setDone(false);
    setConsent(false);
    setSaveLabel("");
    (async () => {
      try {
        if (!token)
          throw new Error("Link incompleto. Peça um novo link à UNK.");
        const { data, error: fault } = await (supabase as any).rpc(
          "get_artist_intake",
          { p_token: token },
        );
        if (fault) throw fault;
        if (!data)
          throw new Error(
            "Este link não está disponível. Ele pode ter expirado ou sido encerrado.",
          );
        if (!alive) return;
        setIntake(data);
        setAnswers(data.answers || {});
        setLogoPath(data.logo_path);
        setLogoName(data.logo_name);
        setDone(data.status === "completed");
        setConsent(Boolean(data.consent_at));
      } catch (failure) {
        if (alive)
          setError(
            failure instanceof Error
              ? failure.message
              : "Não foi possível abrir o questionário. Tente novamente.",
          );
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token, retry]);
  useEffect(() => {
    if (step >= 0) title.current?.focus({ preventScroll: true });
  }, [step]);
  const save = async (finish = false): Promise<boolean> => {
    if (!token || !intake || locked.current) return false;
    if (!consent) {
      setError("Confirme o uso dos dados para continuar.");
      return false;
    }
    if (answers.instagram && !instagramUrl(String(answers.instagram))) {
      setError("Informe um @ ou link válido de perfil do Instagram.");
      return false;
    }
    locked.current = true;
    setBusy(true);
    setError("");
    const requestToken = token;
    try {
      const { error: fault } = await (supabase as any).rpc(
        "save_artist_intake",
        {
          p_token: token,
          p_answers: answers,
          p_logo_path: logoPath,
          p_logo_name: logoName,
          p_finish: finish,
          p_consent: consent,
        },
      );
      if (fault) throw fault;
      if (activeToken.current !== requestToken) return false;
      setSaveLabel("Respostas salvas");
      return true;
    } catch (failure) {
      if (activeToken.current === requestToken)
        setError(
          failure instanceof Error
            ? failure.message
            : "Não foi possível salvar. Suas respostas continuam nesta tela. Tente novamente.",
        );
      return false;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };
  const next = async () => {
    if (step < 0) {
      if (await save())
        setStep(
          questions.findIndex(
            (q) => !q.optional && !questionValid(q, answers[q.id]),
          ) < 0
            ? 0
            : questions.findIndex(
                (q) => !q.optional && !questionValid(q, answers[q.id]),
              ),
        );
      return;
    }
    const question = questions[step];
    if (question && !questionValid(question, answers[question.id])) {
      setError("Responda esta pergunta para continuar.");
      return;
    }
    if (await save()) setStep((value) => value + 1);
  };
  const upload = async (file?: File) => {
    if (!file || !token || locked.current) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size < 1 ||
      file.size > 5 * 1024 * 1024
    ) {
      setError("Escolha uma imagem PNG, JPG ou WEBP de até 5 MB.");
      return;
    }
    locked.current = true;
    setBusy(true);
    setError("");
    const requestToken = token;
    try {
      const { data, error: fault } = await supabase.functions.invoke(
        "artistic-intake-upload",
        { body: { token, name: file.name, mime: file.type, size: file.size } },
      );
      if (fault || !data?.path || !data?.upload_token)
        throw new Error("Não foi possível preparar o envio. Tente novamente.");
      const { error: uploadError } = await supabase.storage
        .from("artist-intake-logos")
        .uploadToSignedUrl(data.path, data.upload_token, file, {
          contentType: file.type,
        });
      if (uploadError) throw uploadError;
      const { error: saveError } = await (supabase as any).rpc(
        "save_artist_intake",
        {
          p_token: token,
          p_answers: answers,
          p_logo_path: data.path,
          p_logo_name: file.name,
          p_finish: false,
          p_consent: consent,
        },
      );
      if (saveError) throw saveError;
      if (activeToken.current !== requestToken) return;
      setLogoPath(data.path);
      setLogoName(file.name);
      setSaveLabel("Logo e respostas salvas");
    } catch {
      if (activeToken.current === requestToken)
        setError(
          "Não foi possível enviar e registrar a logo. Tente novamente.",
        );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };
  const change = (value: string | string[]) => {
    setAnswers((current) => ({ ...current, [questions[step].id]: value }));
    setError("");
    setSaveLabel("Alterações ainda não salvas");
  };
  const question = questions[step];
  const answer = question ? answers[question.id] : undefined;
  return (
    <main className="ap-app iq-app">
      <div className="mx-auto iq-container">
        <PageHeader
          title={
            intake ? `Olá, ${intake.artist_name}.` : "Seu próximo capítulo."
          }
          subtitle={
            intake
              ? `${intake.genre} · Uma direção que começa com você.`
              : "Questionário de direção artística"
          }
          back={null}
        />
        {loading ? (
          <LoadingState label="Preparando seu espaço…" />
        ) : !intake ? (
          <section className="iq-surface">
            <h2>Não conseguimos abrir este link</h2>
            <p role="alert">{error}</p>
            <button
              className="iq-primary"
              onClick={() => setRetry((value) => value + 1)}
            >
              Tentar novamente
            </button>
          </section>
        ) : done ? (
          <section className="iq-surface iq-complete">
            <span className="iq-success">
              <Check />
            </span>
            <p className="ap-eyebrow">Próximo passo</p>
            <h2>Agora, vamos conectar os pontos.</h2>
            <p>
              Suas respostas foram recebidas. A UNK vai analisar seu momento,
              suas expectativas e as referências que você prefere evitar antes
              de conversar sobre uma proposta.
            </p>
            <p className="iq-help">
              O questionário não contrata serviços nem confirma pagamentos.
            </p>
            <Fold title="Consultar minhas respostas">
              {questions.map((q) => (
                <div className="iq-answer" key={q.id}>
                  <small>{q.title}</small>
                  <ReadableContent
                    value={
                      q.type === "logo"
                        ? logoName || "Sem anexo"
                        : answers[q.id] || "Não informado"
                    }
                  />
                </div>
              ))}
            </Fold>
          </section>
        ) : (
          <>
            {step >= 0 && (
              <div className="iq-progress">
                <div>
                  <span>
                    {step < questions.length
                      ? stages[question.stage]
                      : "Revisão final"}
                  </span>
                  <span>
                    {Math.min(step + 1, questions.length)} / {questions.length}
                  </span>
                </div>
                <progress
                  value={Math.min(step + 1, questions.length)}
                  max={questions.length}
                  aria-label="Progresso do questionário"
                />
              </div>
            )}
            <section className="iq-surface iq-question" key={step}>
              {step < 0 ? (
                <>
                  <p className="ap-eyebrow">Um olhar para o seu projeto</p>
                  <h2>
                    Primeiro, entender.
                    <br />
                    Depois, criar.
                  </h2>
                  <p>
                    Vamos conhecer sua carreira, o que você espera da nossa
                    parceria e o que não combina com sua expressão visual.
                  </p>
                  <ol className="iq-roadmap">
                    {stages.map((stage, index) => (
                      <li key={stage}>
                        <span>0{index + 1}</span>
                        {stage}
                      </li>
                    ))}
                  </ol>
                  <p className="iq-help">
                    Uma pergunta por vez. Ao continuar, cada resposta é salva.
                    Você pode voltar pelo mesmo link antes de finalizar.
                  </p>
                  <label className="iq-consent">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(event) => setConsent(event.target.checked)}
                    />
                    <span>
                      Autorizo a UNK a usar minhas respostas, perfil e logo para
                      analisar meu projeto e preparar o contato comercial. Li a{" "}
                      <a href="/privacidade" target="_blank" rel="noreferrer">
                        Política de Privacidade
                      </a>
                      .
                    </span>
                  </label>
                </>
              ) : step === questions.length ? (
                <>
                  <p className="ap-eyebrow">Antes de enviar</p>
                  <h2 ref={title} tabIndex={-1}>
                    Tudo representa seu momento?
                  </h2>
                  <p>
                    Revise suas respostas. Depois de enviar, este link ficará
                    disponível apenas para consulta.
                  </p>
                  <div className="iq-review">
                    {questions.map((q, index) => (
                      <button
                        key={q.id}
                        disabled={busy}
                        onClick={() => setStep(index)}
                      >
                        <span>
                          <small>{q.title}</small>
                          <strong>
                            {q.type === "logo"
                              ? logoName || "Sem anexo"
                              : Array.isArray(answers[q.id])
                                ? (answers[q.id] as string[]).join(" · ")
                                : answers[q.id] || "Não informado"}
                          </strong>
                        </span>
                        <span>Editar</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <p className="ap-eyebrow">
                    {String(step + 1).padStart(2, "0")} ·{" "}
                    {stages[question.stage]}
                  </p>
                  <h2 ref={title} tabIndex={-1}>
                    {question.title}
                  </h2>
                  {question.hint && <p id="question-hint">{question.hint}</p>}
                  <fieldset disabled={busy} className="iq-fieldset">
                    <legend className="sr-only">{question.title}</legend>
                    {question.type === "text" &&
                      (question.id === "instagram" ? (
                        <input
                          aria-label={question.title}
                          aria-describedby="question-hint"
                          value={String(answer || "")}
                          onChange={(event) => change(event.target.value)}
                          placeholder="@seuperfil"
                          maxLength={300}
                          autoCapitalize="none"
                          autoCorrect="off"
                        />
                      ) : (
                        <textarea
                          aria-label={question.title}
                          aria-describedby={
                            question.hint ? "question-hint" : undefined
                          }
                          value={String(answer || "")}
                          onChange={(event) => change(event.target.value)}
                          placeholder="Conte com suas palavras…"
                          maxLength={4000}
                          rows={5}
                        />
                      ))}
                    {(question.type === "choice" ||
                      question.type === "multi") && (
                      <div className="iq-options">
                        {question.options!.map((option) => {
                          const checked =
                            question.type === "multi"
                              ? Array.isArray(answer) && answer.includes(option)
                              : answer === option;
                          return (
                            <label
                              className={`iq-option ${checked ? "selected" : ""}`}
                              key={option}
                            >
                              <input
                                type={
                                  question.type === "multi"
                                    ? "checkbox"
                                    : "radio"
                                }
                                name={question.id}
                                checked={checked}
                                onChange={() => {
                                  if (question.type === "choice")
                                    change(option);
                                  else {
                                    const values = Array.isArray(answer)
                                      ? answer
                                      : [];
                                    if (
                                      question.id === "not_me" &&
                                      !checked &&
                                      values.length >= 3
                                    ) {
                                      setError(
                                        "Escolha até três características.",
                                      );
                                      return;
                                    }
                                    change(
                                      checked
                                        ? values.filter((v) => v !== option)
                                        : [...values, option],
                                    );
                                  }
                                }}
                              />
                              <span>{option}</span>
                              <span className="iq-radio">
                                {checked && <Check size={14} />}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                    {question.type === "visual" && (
                      <VisualChoice
                        question={question}
                        value={String(answer || "")}
                        artistName={intake.artist_name}
                        onChange={change}
                      />
                    )}
                    {question.type === "logo" && (
                      <div className="iq-upload">
                        <FileUp size={32} />
                        <strong>
                          {logoName || "Sua marca, do jeito que ela é hoje."}
                        </strong>
                        <label className="iq-secondary">
                          {logoPath ? "Trocar arquivo" : "Selecionar logo"}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(event) => {
                              void upload(event.target.files?.[0]);
                              event.target.value = "";
                            }}
                          />
                        </label>
                        {logoPath && (
                          <>
                            <span>Arquivo salvo para análise da equipe.</span>
                            <button
                              type="button"
                              className="iq-text-button"
                              onClick={() => {
                                setLogoPath(null);
                                setLogoName(null);
                                setSaveLabel("Remoção será salva ao continuar");
                              }}
                            >
                              Remover deste questionário
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </fieldset>
                </>
              )}
              {error && (
                <p className="iq-error" role="alert">
                  {error}
                </p>
              )}
              <footer className="iq-actions">
                <div className="iq-action-row">
                  <button
                    className="iq-secondary"
                    disabled={step < 0 || busy}
                    onClick={() => {
                      setStep((value) => value - 1);
                      setError("");
                    }}
                  >
                    <ArrowLeft size={17} />
                    Voltar
                  </button>
                  {step === questions.length ? (
                    <button
                      disabled={busy}
                      className="iq-primary"
                      onClick={async () => {
                        const invalid = questions.findIndex(
                          (q) => !questionValid(q, answers[q.id]),
                        );
                        if (invalid >= 0) {
                          setStep(invalid);
                          setError("Complete esta resposta antes de enviar.");
                          return;
                        }
                        if (await save(true)) setDone(true);
                      }}
                    >
                      {busy ? (
                        <Loader2 className="iq-spin" size={17} />
                      ) : (
                        <Check size={17} />
                      )}
                      Enviar respostas
                    </button>
                  ) : (
                    <button
                      disabled={busy || (step < 0 && !consent)}
                      className="iq-primary"
                      onClick={() => void next()}
                    >
                      {busy ? <Loader2 className="iq-spin" size={17} /> : null}
                      {step < 0 ? "Vamos começar" : "Salvar e continuar"}
                      <ArrowRight size={17} />
                    </button>
                  )}
                </div>
                <span role="status" className="iq-save-status">
                  {busy
                    ? "Salvando…"
                    : saveLabel || "Você pode revisar antes do envio final"}
                </span>
              </footer>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
