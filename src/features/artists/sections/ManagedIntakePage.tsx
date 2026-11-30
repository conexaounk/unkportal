import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Save, FolderPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { questions, stages, type Answers } from "../lib/model";
import { ManagedQuestionField } from "../components/ManagedQuestionField";
import { managedAnswers, managedIntakeSchema } from "../lib/managedIntake";
import { saveManagedIntake } from "../lib/managedIntake.functions";

export function ManagedIntakePage({
  intakeId,
  artistName = "",
  genre: initialGenre = "",
  initialAnswers = {},
}: {
  intakeId?: string;
  artistName?: string;
  genre?: string;
  initialAnswers?: Answers;
}) {
  const [name, setName] = useState(artistName);
  const [genre, setGenre] = useState(initialGenre);
  const [answers, setAnswers] = useState<Answers>(managedAnswers(initialAnswers));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = useServerFn(saveManagedIntake);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const submit = async (finish: boolean) => {
    setError("");
    const parsed = managedIntakeSchema.safeParse({
      intakeId,
      artistName: name,
      genre,
      answers,
      finish,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revise os dados do artista.");
      return;
    }
    setBusy(true);
    try {
      const result = await save({ data: parsed.data });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["artists"] }),
        qc.invalidateQueries({ queryKey: ["artist", result.intakeId] }),
      ]);
      await navigate({
        to: "/admin/artistas/$intakeId/workspace",
        params: { intakeId: result.intakeId },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar o artista.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void submit(false);
      }}
      className="space-y-8 p-4 text-foreground sm:p-6"
    >
      <header className="border-b border-border pb-4">
        <h1 className="text-2xl font-semibold">
          {intakeId ? "Atualizar respostas" : "Cadastrar artista"}
        </h1>
      </header>
      <fieldset disabled={busy} className="space-y-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            Nome artístico
            <Input
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="text-sm">
            Gênero / vertente
            <Input
              required
              minLength={2}
              maxLength={120}
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
            />
          </label>
        </div>
        {stages.map((stage, index) => (
          <section key={stage} className="space-y-6 border-t border-border pt-6">
            <h2 className="text-lg font-semibold">{stage}</h2>
            {questions
              .filter((q) => q.stage === index && q.type !== "logo")
              .map((q) => (
                <ManagedQuestionField
                  key={q.id}
                  question={q}
                  value={answers[q.id]}
                  onChange={(value) => setAnswers((current) => ({ ...current, [q.id]: value }))}
                />
              ))}
          </section>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="break-words text-sm text-destructive">
          {error}
        </p>
      )}
      <footer className="sticky bottom-0 flex flex-wrap gap-3 border-t border-border bg-background py-4">
        <Button type="submit" variant="outline" disabled={busy}>
          <Save size={16} className="mr-2" />
          {busy ? "Salvando…" : "Salvar parcial e abrir espaço"}
        </Button>
        <Button type="button" disabled={busy} onClick={() => void submit(true)}>
          <FolderPlus size={16} className="mr-2" />
          Concluir respostas e abrir espaço
        </Button>
      </footer>
    </form>
  );
}
