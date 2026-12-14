import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/features/auth/auth";
import { artistWorkerRequest } from "@/features/artists/lib/workerApi";
import { Send, X } from "lucide-react";
import { isTaskOpen, localDateKey, type DashboardResponse } from "../lib/model";

export default function DashboardAssistant() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [tasks, setTasks] = useState<DashboardResponse["data"]["tasks"]>([]);
  const [events, setEvents] = useState<DashboardResponse["data"]["events"]>([]);
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [assistantAnswer, setAssistantAnswer] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const assistantPromptRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isAuthLoading || !user) return;

    let active = true;
    setIsLoading(true);
    void artistWorkerRequest<DashboardResponse>("/api/app/dashboard")
      .then(({ data }) => {
        if (!active) return;
        setTasks(data.tasks.filter((task) => task.category?.toLowerCase() !== "note"));
        setEvents(data.events);
        setIsLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        console.error("Não foi possível carregar os dados do assistente:", error);
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthLoading, user]);

  useLayoutEffect(() => {
    const textarea = assistantPromptRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 80)}px`;
  }, [assistantPrompt]);

  const todayKey = localDateKey(new Date());
  const openTasks = tasks.filter((task) => isTaskOpen(task.status));
  const tasksDueToday = openTasks.filter((task) => localDateKey(new Date(task.date)) === todayKey);
  const overdueTasks = openTasks.filter((task) => localDateKey(new Date(task.date)) < todayKey);

  function answerAssistant(question: string) {
    const normalized = question.trim().toLocaleLowerCase("pt-BR");
    if (!normalized) return;

    if (normalized.includes("atras")) {
      setAssistantAnswer(
        overdueTasks.length
          ? `Compromissos atrasados: ${overdueTasks.map((task) => task.title).join("; ")}.`
          : "Não há tarefas atrasadas entre os itens carregados da agenda.",
      );
    } else if (normalized.includes("prior")) {
      const priorities = [...overdueTasks, ...tasksDueToday].slice(0, 5).map((task) => task.title);
      setAssistantAnswer(
        priorities.length
          ? `Prioridades encontradas: ${priorities.join("; ")}.`
          : "Não encontrei compromissos para hoje ou atrasos nos dados carregados.",
      );
    } else if (
      normalized.includes("resum") ||
      normalized.includes("dia") ||
      normalized.includes("agenda")
    ) {
      const nextEventNames = events.slice(0, 3).map((event) => event.event_name);
      setAssistantAnswer(
        `Hoje há ${tasksDueToday.length} compromisso(s) na agenda${
          nextEventNames.length ? ` e os próximos eventos são ${nextEventNames.join(", ")}` : ""
        }.`,
      );
    } else if (
      normalized.includes("financeir") ||
      normalized.includes("pagamento") ||
      normalized.includes("cachê") ||
      normalized.includes("cache")
    ) {
      setAssistantAnswer(
        "As pendências financeiras estão listadas somente no card Pendências Financeiras.",
      );
    } else {
      setAssistantAnswer(
        "Posso consultar o resumo do dia, compromissos atrasados ou prioridades da agenda.",
      );
    }
    setAssistantPrompt("");
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-12 items-center gap-2 rounded-full border border-white/15 bg-[#17181a] px-5 text-sm font-semibold text-white shadow-xl transition hover:bg-zinc-800"
        >
          <Send className="h-4 w-4" />
          <span>Conversar com assistente</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="w-[min(360px,calc(100vw-1.5rem))] rounded-[24px] border-white/20 bg-zinc-100 p-4 shadow-2xl"
      >
        <div className="flex flex-col gap-1.5">
          <div className="my-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-white">
              Assistente UNK
            </span>
            <span className="shrink-0 font-mono text-[10px] font-bold text-zinc-600">
              {isLoading ? "Carregando" : `${openTasks.length} abertas`}
            </span>
          </div>

          {assistantAnswer && (
            <div
              role="status"
              className="flex items-center justify-between gap-2 rounded-xl bg-zinc-900/10 px-3 py-1.5 text-[11px] font-medium leading-snug text-zinc-900"
            >
              <p className="line-clamp-2">{assistantAnswer}</p>
              <button
                type="button"
                aria-label="Nova pergunta"
                onClick={() => setAssistantAnswer("")}
                className="shrink-0 rounded-full p-1 text-zinc-600 hover:bg-zinc-900/15 hover:text-zinc-950"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              answerAssistant(assistantPrompt);
            }}
            className="w-full rounded-2xl border border-zinc-900/15 bg-white p-1.5 transition-colors focus-within:border-zinc-900/40"
          >
            <textarea
              value={assistantPrompt}
              onChange={(event) => setAssistantPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  answerAssistant(assistantPrompt);
                }
              }}
              aria-label="Pergunte à IA sobre sua agenda"
              placeholder="Pergunte sobre seus compromissos, pendências ou eventos..."
              ref={assistantPromptRef}
              rows={2}
              className="block max-h-20 min-h-10 w-full resize-none overflow-y-auto bg-transparent px-2 py-1 text-xs leading-5 text-zinc-950 outline-none placeholder:text-zinc-500"
            />
            <div className="mt-1 flex min-h-8 items-center gap-1 overflow-hidden">
              <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
                {["Resuma meu dia", "O que atrasou?", "Prioridades"].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => answerAssistant(suggestion)}
                    className="shrink-0 rounded-full bg-zinc-900/10 px-2 py-1 text-[9px] font-semibold text-zinc-700 transition hover:bg-zinc-900 hover:text-white"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={!assistantPrompt.trim()}
                title="Enviar pergunta para a IA"
                aria-label="Enviar pergunta para a IA"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white shadow-sm transition hover:scale-105 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </div>
      </PopoverContent>
    </Popover>
  );
}
