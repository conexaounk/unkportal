import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Eye, FileEdit, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { generateArtistDossier } from "../lib/dossier.functions";
import { dossierInputSchema, type GeneratedDossier } from "../lib/dossier";
import { clearInbox, readInbox, type InboxItem } from "../lib/dossierInbox";

export function DossierGeneratorPanel({
  intakeId,
  initialAnswers,
  hasGenerated,
  onGenerated,
  onOpenPreview,
  onOpenEditor,
}: {
  intakeId: string;
  initialAnswers: string;
  hasGenerated: boolean;
  onGenerated: (dossier: GeneratedDossier) => void;
  onOpenPreview: () => void;
  onOpenEditor: () => void;
}) {
  const [answers, setAnswers] = useState(initialAnswers);
  const [extraNotes, setExtraNotes] = useState("");
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const generate = useServerFn(generateArtistDossier);

  useEffect(() => {
    setInbox(readInbox(intakeId));
  }, [intakeId]);

  const appendInbox = () => {
    if (!inbox.length) return;
    const block = inbox.map((item) => `${item.label}: ${item.text}`).join("\n\n");
    setAnswers((curr) => (curr.trim() ? `${curr.trim()}\n\n${block}` : block));
    clearInbox(intakeId);
    setInbox([]);
  };

  const handleGenerate = async () => {
    setError("");
    const parsed = dossierInputSchema.safeParse({
      intakeId,
      answers,
      ...(extraNotes.trim() ? { extraNotes: extraNotes.trim() } : {}),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revise as respostas antes de gerar.");
      return;
    }
    setBusy(true);
    try {
      const result = await generate({ data: parsed.data });
      onGenerated(result.dossier);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível gerar o dossiê.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-card p-5">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">Gerar dossiê personalizado com IA</h2>
        <p className="text-sm text-muted-foreground">
          Forneça ou complemente as respostas do questionário do artista. O modelo gera o dossiê em
          rascunho para você revisar e visualizar na prévia do artista antes de salvar ou publicar.
        </p>
      </header>

      {inbox.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3 text-sm">
          <span>
            {inbox.length} {inbox.length === 1 ? "resposta copiada" : "respostas copiadas"} da aba
            Respostas pronta(s) para incluir.
          </span>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={appendInbox}>
              Incluir nas respostas
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                clearInbox(intakeId);
                setInbox([]);
              }}
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      )}

      <label className="block space-y-2 text-sm font-medium">
        <span>Respostas do questionário do artista</span>
        <Textarea
          className="min-h-56 font-normal"
          maxLength={30000}
          placeholder="Cole ou edite aqui as respostas do questionário do artista (trajetória, referências, rejeições visuais, objetivos, necessidades)..."
          value={answers}
          onChange={(e) => setAnswers(e.target.value)}
          disabled={busy}
        />
        <span className="block text-xs font-normal text-muted-foreground">
          {answers.length.toLocaleString("pt-BR")} / 30.000 caracteres
        </span>
      </label>

      <label className="block space-y-2 text-sm font-medium">
        <span>Direcionamento adicional do gestor (opcional)</span>
        <Textarea
          className="min-h-24 font-normal"
          maxLength={4000}
          placeholder="Ex.: focar em festivais de psytrance, tom direto e contemporâneo, evitar estética neon..."
          value={extraNotes}
          onChange={(e) => setExtraNotes(e.target.value)}
          disabled={busy}
        />
      </label>

      {error && (
        <p role="alert" className="break-words text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => void handleGenerate()} disabled={busy}>
          <Sparkles size={16} className="mr-2" />
          {busy ? "Gerando dossiê personalizado…" : "Gerar dossiê com IA"}
        </Button>
        {hasGenerated && (
          <>
            <Button type="button" variant="secondary" onClick={onOpenPreview} disabled={busy}>
              <Eye size={16} className="mr-2" />
              Ver prévia do artista
            </Button>
            <Button type="button" variant="outline" onClick={onOpenEditor} disabled={busy}>
              <FileEdit size={16} className="mr-2" />
              Revisar no editor
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
