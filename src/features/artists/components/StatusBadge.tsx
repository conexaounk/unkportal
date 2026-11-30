import { journeySteps } from "../lib/journey";
import { cn } from "@/lib/utils";

export function StatusBadge({ stage, className }: { stage: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-foreground",
        className,
      )}
    >
      {journeySteps[stage]}
    </span>
  );
}
