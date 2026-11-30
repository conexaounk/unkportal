import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { visualAlternatives, type Question, type Answer } from "../lib/model";

export function ManagedQuestionField({
  question: q,
  value,
  onChange,
}: {
  question: Question;
  value?: Answer;
  onChange: (value: Answer) => void;
}) {
  const id = `managed-${q.id}`;
  const choices =
    q.type === "visual" ? [...(q.options ?? []), ...visualAlternatives] : (q.options ?? []);
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium">
        {q.title}
        {q.optional && <span className="ml-2 text-xs text-muted-foreground">Opcional</span>}
      </label>
      {q.type === "text" ? (
        <Textarea
          id={id}
          maxLength={4000}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : q.type === "multi" ? (
        <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={q.title}>
          {choices.map((option) => {
            const selected = Array.isArray(value) ? value : [];
            return (
              <label key={option} className="flex items-start gap-2 text-sm">
                <Checkbox
                  checked={selected.includes(option)}
                  disabled={q.id === "not_me" && selected.length >= 3 && !selected.includes(option)}
                  onCheckedChange={(checked) =>
                    onChange(
                      checked ? [...selected, option] : selected.filter((item) => item !== option),
                    )
                  }
                />
                <span>{option}</span>
              </label>
            );
          })}
        </div>
      ) : (
        <Select
          value={typeof value === "string" && value ? value : undefined}
          onValueChange={onChange}
        >
          <SelectTrigger id={id}>
            <SelectValue placeholder="Selecione uma resposta" />
          </SelectTrigger>
          <SelectContent>
            {choices.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
