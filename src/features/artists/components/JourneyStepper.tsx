import { Check } from "lucide-react";
import { journeySteps } from "../lib/journey";
import { cn } from "@/lib/utils";

export function JourneyStepper({ stage }: { stage: number }) {
  return (
    <ol className="flex gap-2 overflow-x-auto pb-1" aria-label="Jornada do artista">
      {journeySteps.map((label, i) => (
        <li
          key={label}
          aria-current={i === stage ? "step" : undefined}
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs",
            i < stage && "border-primary/40 text-foreground",
            i === stage && "border-primary bg-primary text-primary-foreground",
            i > stage && "border-border text-muted-foreground",
          )}
        >
          {i < stage ? <Check size={12} /> : <span>{i + 1}</span>}
          {label}
        </li>
      ))}
    </ol>
  );
}
