import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/auth";
import { artistWorkerRequest } from "@/features/artists/lib/workerApi";
import {
  appWorkerResource,
  createAppResource,
  updateAppResource,
} from "@/features/app/lib/workerApi";
import {
  buildMonthCalendar,
  isTaskOpen,
  localDateKey,
  type DashboardArtist,
  type DashboardDj,
  type DashboardEvent,
  type DashboardNotification,
  type DashboardPayment,
  type DashboardResponse,
  type DashboardTask,
  type WelcomePhrase,
} from "../lib/model";

export function useDashboard() {
  const { user, signOut } = useAuth();
  const [djs, setDjs] = useState<DashboardDj[]>([]);
  const [artists, setArtists] = useState<DashboardArtist[]>([]);
  const [tasks, setTasks] = useState<DashboardTask[]>([]);
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [notifications, setNotifications] = useState<DashboardNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState("");
  const [payments, setPayments] = useState<DashboardPayment[]>([]);
  const [paymentCount, setPaymentCount] = useState(0);
  const [eventCount, setEventCount] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [phraseDateKey, setPhraseDateKey] = useState(() => localDateKey(new Date()));
  const [welcomePhrase, setWelcomePhrase] = useState<string | null>(null);
  const [welcomePhraseError, setWelcomePhraseError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [assistantAnswer, setAssistantAnswer] = useState("");
  const [showAllPayments, setShowAllPayments] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = new Date();
      setNow(current);
      const nextKey = localDateKey(current);
      setPhraseDateKey((previous) => (previous === nextKey ? previous : nextKey));
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    setWelcomePhrase(null);
    setWelcomePhraseError("");

    async function loadWelcomePhrase() {
      try {
        const response = await artistWorkerRequest<DashboardResponse>("/api/app/dashboard");
        if (!active) return;
        const phrases = response.data.welcomePhrases.filter(
          (row): row is WelcomePhrase & { frases: string } =>
            typeof row.frases === "string" && row.frases.trim().length > 0,
        );
        if (phrases.length === 0) {
          setWelcomePhraseError("Nenhuma frase cadastrada para exibir.");
          return;
        }

        const storageKey = `unk-welcome-phrase:${user?.id}:${phraseDateKey}`;
        let savedPhraseId: string | null = null;
        try {
          savedPhraseId = window.localStorage.getItem(storageKey);
        } catch (storageError) {
          console.error("Não foi possível ler a frase diária salva:", storageError);
        }

        const phrase =
          phrases.find((row) => row.id === savedPhraseId) ??
          phrases[Math.floor(Math.random() * phrases.length)];
        if (!phrase) {
          setWelcomePhraseError("Não foi possível selecionar uma frase do dia.");
          return;
        }

        if (phrase.id !== savedPhraseId) {
          try {
            window.localStorage.setItem(storageKey, phrase.id);
          } catch (storageError) {
            console.error("Não foi possível salvar a frase diária:", storageError);
          }
        }
        setWelcomePhrase(phrase.frases.trim());
      } catch (error) {
        if (!active) return;
        console.error("Não foi possível carregar a frase do dia:", error);
        setWelcomePhraseError("Não foi possível carregar a frase do dia.");
      }
    }

    void loadWelcomePhrase();
    return () => {
      active = false;
    };
  }, [phraseDateKey, user?.id]);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      if (!user) {
        setLoadError("Não foi possível identificar a sessão atual.");
        setIsLoading(false);
        return;
      }

      try {
        const response = await artistWorkerRequest<DashboardResponse>("/api/app/dashboard");
        if (!active) return;
        const dashboard = response.data;
        setDjs(dashboard.djs);
        setArtists(dashboard.artists);
        setEvents(dashboard.events);
        setEventCount(dashboard.eventCount);
        setPayments(dashboard.payments);
        setPaymentCount(dashboard.paymentCount);
        setTasks(dashboard.tasks.filter((task) => task.category?.toLowerCase() !== "note"));
        setNotifications(dashboard.notifications);
        setNotificationsError("");
        setNotificationsLoading(false);
        setIsLoading(false);
      } catch (error) {
        if (!active) return;
        console.error("Não foi possível carregar os dados do dashboard:", error);
        setNotificationsError("Não foi possível carregar as notificações.");
        setNotificationsLoading(false);
        setLoadError("Não foi possível carregar os dados do workspace. Tente novamente.");
        setIsLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [user]);

  const rawGreetingName = String(
    user?.user_metadata.full_name || user?.email?.split("@")[0] || "bem-vindo",
  ).trim();
  const greetingName =
    rawGreetingName.charAt(0).toLocaleUpperCase("pt-BR") + rawGreetingName.slice(1);
  const localHour = now.getHours();
  const greeting =
    localHour >= 5 && localHour < 12 ? "Bom dia" : localHour < 18 ? "Boa tarde" : "Boa noite";
  const dateLabel = new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  })
    .format(now)
    .replace(".", "");
  const timeLabel = now.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const todayKey = localDateKey(now);
  const openTasks = tasks.filter((task) => isTaskOpen(task.status));
  const tasksDueToday = openTasks.filter((task) => localDateKey(new Date(task.date)) === todayKey);
  const overdueTasks = openTasks.filter((task) => localDateKey(new Date(task.date)) < todayKey);
  const futureTasks = openTasks.filter((task) => localDateKey(new Date(task.date)) > todayKey);
  const pendingCommitments = [...overdueTasks, ...futureTasks];
  const { monthLabel, cells: calendarCells } = buildMonthCalendar(now);
  const eventsByDate = new Map<string, DashboardEvent[]>();
  for (const event of events) {
    const key = event.event_date.slice(0, 10);
    const list = eventsByDate.get(key) ?? [];
    list.push(event);
    eventsByDate.set(key, list);
  }

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      const { error } = await signOut();
      if (error) toast.error("Não foi possível sair da conta.", { description: error.message });
    } catch (error) {
      toast.error("Não foi possível sair da conta.", {
        description: error instanceof Error ? error.message : "Tente novamente.",
      });
    } finally {
      setIsSigningOut(false);
    }
  }

  async function createDashboardTask(title: string, status: string) {
    if (!user) return false;
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);
    try {
      const task = await createAppResource<DashboardTask>(appWorkerResource("agenda"), {
        title,
        description: null,
        date: dueDate.toISOString(),
        category: "task",
        status,
      });
      setTasks((current) => [task, ...current]);
      return true;
    } catch (error) {
      toast.error("Não foi possível criar a tarefa.", {
        description: error instanceof Error ? error.message : "Tente novamente.",
      });
      return false;
    }
  }

  async function updateDashboardTaskStatus(task: DashboardTask, status: string) {
    if (!user) return false;
    try {
      await updateAppResource<DashboardTask>(appWorkerResource("agenda"), task.id, { status });
      setTasks((current) =>
        current.map((item) => (item.id === task.id ? { ...item, status } : item)),
      );
      return true;
    } catch (error) {
      toast.error("Não foi possível mover a tarefa.", {
        description: error instanceof Error ? error.message : "Tente novamente.",
      });
      return false;
    }
  }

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
      const priorities = [
        ...overdueTasks.map((task) => task.title),
        ...tasksDueToday.map((task) => task.title),
      ].slice(0, 5);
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

  return {
    djs,
    artists,
    tasks,
    events,
    notifications,
    notificationsLoading,
    notificationsError,
    payments,
    paymentCount,
    eventCount,
    welcomePhrase,
    welcomePhraseError,
    isLoading,
    isSigningOut,
    loadError,
    assistantPrompt,
    setAssistantPrompt,
    assistantAnswer,
    setAssistantAnswer,
    showAllPayments,
    setShowAllPayments,
    greeting,
    greetingName,
    dateLabel,
    timeLabel,
    openTaskCount: openTasks.length,
    tasksDueToday,
    pendingCommitments,
    todayKey,
    monthLabel,
    calendarCells,
    eventsByDate,
    handleSignOut,
    createDashboardTask,
    updateDashboardTaskStatus,
    answerAssistant,
  };
}
