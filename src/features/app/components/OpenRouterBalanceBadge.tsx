import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { artistWorkerRequest } from "@/features/artists/lib/workerApi";

export interface OpenRouterCredits {
  total_credits: number;
  total_usage: number;
  remaining: number;
}

export function useOpenRouterCredits() {
  return useQuery<OpenRouterCredits>({
    queryKey: ["openrouter-credits"],
    queryFn: () => artistWorkerRequest<OpenRouterCredits>("/api/openrouter-credits"),
    refetchInterval: 60_000,
    retry: 1,
  });
}

export function OpenRouterBalanceBadge() {
  const { data, isLoading, isError, refetch, isFetching } = useOpenRouterCredits();
  const isLow = (data?.remaining ?? 0) < 2;

  return (
    <button
      type="button"
      onClick={() => void refetch()}
      title="Clique para atualizar saldo OpenRouter"
      aria-label="Atualizar saldo OpenRouter"
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-md transition ${
        isLow
          ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
          : "border-white/10 bg-white/5 text-zinc-200 hover:border-cyan-400/40"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isLow ? "animate-pulse bg-amber-400" : "bg-emerald-400"
        }`}
      />
      <span>OpenRouter:</span>
      <span className="font-mono font-semibold text-white">
        {isLoading ? "..." : isError ? "indisponível" : `$${data?.remaining.toFixed(2)}`}
      </span>
      {!isLoading && !isError && data && (
        <span className="text-[11px] text-zinc-400">(usado ${data.total_usage.toFixed(2)})</span>
      )}
      {isFetching && !isLoading && <RefreshCw size={11} className="animate-spin text-cyan-400" />}
    </button>
  );
}
