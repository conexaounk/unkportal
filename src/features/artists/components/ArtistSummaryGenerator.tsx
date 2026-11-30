import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { generateArtistSummary } from "../lib/summary.functions";
import { summaryInputSchema } from "../lib/summary";
import { useDossierActions } from "../hooks/useDossier";

export function ArtistSummaryGenerator({
  intakeId,
  artistName,
  initialAnswers,
}: {
  intakeId: string;
  artistName: string;
  initialAnswers: string;
}) {
  const [answers, setAnswers] = useState(initialAnswers);
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const generate = useServerFn(generateArtistSummary);
  const actions = useDossierActions(intakeId);
  const saving = actions.saveSummary.isPending;
  const run = async () => {
    setError("");
    const input = summaryInputSchema.safeParse({ intakeId, answers });
    if (!input.success) {
      setError(input.error.issues[0]?.message ?? "Revise as respostas.");
      return;
    }
    setBusy(true);
    try {
      setSummary((await generate({ data: input.data })).summary);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível gerar o resumo.");
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    setError("");
    try {
      await actions.saveSummary.mutateAsync({ summary, artistName });
      toast.success("Resumo salvo no rascunho do dossiê. A publicação não foi alterada.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  };
  return (
    <section className="space-y-4 border-b border-border pb-8">
      <h2 className="text-lg font-semibold">Resumo personalizado · Dossiê</h2>
      <label className="block text-sm">
        Respostas fornecidas pelo gestor
        <Textarea
          className="mt-2 min-h-40"
          maxLength={30000}
          value={answers}
          onChange={(e) => setAnswers(e.target.value)}
          disabled={busy || saving}
        />
      </label>
      <Button onClick={() => void run()} disabled={busy || saving}>
        <Sparkles className="mr-2" size={16} />
        {busy ? "Gerando resumo…" : "Gerar resumo com IA"}
      </Button>
      {error && (
        <p role="alert" className="break-words text-sm text-destructive">
          {error}
        </p>
      )}
      {summary && (
        <>
          <label className="block text-sm">
            Resumo para revisão
            <Textarea
              className="mt-2 min-h-64"
              maxLength={12000}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              disabled={busy || saving}
            />
          </label>
          <Button onClick={() => void save()} disabled={busy || saving || !summary.trim()}>
            <Save size={16} className="mr-2" />
            {saving ? "Salvando…" : "Salvar resumo no rascunho"}
          </Button>
        </>
      )}
    </section>
  );
}
