import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { questions } from "../lib/model";
import { answerLabel, answerText } from "../lib/answers";
import { pushInbox } from "../lib/dossierInbox";

export function AnswerField({
  intakeId,
  questionId,
  value,
  artistName,
}: {
  intakeId: string;
  questionId: string;
  value: unknown;
  artistName: string;
}) {
  const text = answerText(value),
    label = answerLabel(questionId);
  const question = questions.find((q) => q.id === questionId);
  if (!text) return null;
  const copy = () => {
    try {
      pushInbox(intakeId, { questionId, label, text });
      toast.success("Resposta reservada para o dossiê.");
    } catch {
      toast.error("Não foi possível copiar a resposta neste navegador.");
    }
  };
  return (
    <article className="border-b border-border py-5 last:border-0">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="text-sm font-medium text-muted-foreground">{label}</h3>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Copiar para o dossiê: ${label}`}
          title="Copiar para o dossiê"
          onClick={copy}
        >
          <Copy size={16} />
        </Button>
      </div>
      {question?.type === "visual" ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {question.options?.map((option, index) => (
            <div
              key={option}
              className={`min-w-0 overflow-hidden rounded-lg border ${text === option ? "border-destructive bg-destructive/10" : "border-border bg-muted/30"}`}
            >
              <div className={`iq-board iq-${question.visualSet}-${index}`} aria-hidden="true">
                <div className="iq-board-meta">ARTIST / DIRECTION</div>
                <div className="iq-board-art">
                  <i />
                  <i />
                  <i />
                </div>
                <strong>{artistName || "ARTISTA"}</strong>
                <div className="iq-board-bottom">
                  <span>NOVO CAPÍTULO</span>
                  <span>VOL. 01 ↗</span>
                </div>
              </div>
              <div className="p-3 text-sm">
                <p>{option}</p>
                <p
                  className={`mt-1 text-xs ${text === option ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {text === option ? "Menos representa o artista" : "Não selecionada"}
                </p>
              </div>
            </div>
          ))}
          {!question.options?.includes(text) && <p className="text-sm sm:col-span-3">{text}</p>}
        </div>
      ) : (
        <p className="whitespace-pre-wrap break-words text-sm leading-7">{text}</p>
      )}
    </article>
  );
}
