import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/auth";
import { artistWorkerRequest } from "@/features/artists/lib/workerApi";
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
  const { user, isLoading: isAuthLoading } = useAuth();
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
  const [loadError, setLoadError] = useState("");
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
    if (isAuthLoading || !user) return;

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
  }, [isAuthLoading, phraseDateKey, user?.id]);

  useEffect(() => {
    if (isAuthLoading) return;

    let active = true;

    async function loadDashboard() {
      if (!user) {
        setLoadError("Não foi possível identificar a sessão atual.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setLoadError("");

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
  }, [isAuthLoading, user]);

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
    loadError,
    showAllPayments,
    setShowAllPayments,
    greeting,
    greetingName,
    dateLabel,
    timeLabel,
    tasksDueToday,
    pendingCommitments,
    todayKey,
    monthLabel,
    calendarCells,
    eventsByDate,
  };
}
