import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Disc3,
  Headphones,
  Loader2,
  LogOut,
  MapPin,
  Plus,
  Send,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toast } from "sonner";
import { useAuth } from "../contexts/auth";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { supabase } from "../integrations/supabase/client";
import type { Database, Tables } from "../integrations/supabase/types";

type DashboardDj = Pick<Tables<"djs">, "id" | "artist_name" | "full_name" | "genre" | "avatar_url">;
type DashboardArtist = Pick<
  Tables<"artist_intakes">,
  "id" | "artist_name" | "genre" | "artist_user_id"
> & { avatar_url: string | null };
type DashboardTask = Pick<Tables<"agenda_items">, "id" | "title" | "date" | "status" | "category">;
type DashboardNotification = Pick<
  Tables<"notifications">,
  "id" | "title" | "message" | "created_at" | "is_read"
>;
type DashboardEvent = Pick<
  Tables<"admin_events">,
  "id" | "event_name" | "event_date" | "event_time" | "location" | "dj_id"
>;
type DashboardPayment = Pick<
  Tables<"admin_events">,
  "id" | "event_name" | "event_date" | "cache_value" | "payment_status"
>;
type WelcomePhrase = { id: number; frases: string | null };
type WelcomePhraseDatabase = Database & {
  public: Database["public"] & {
    Tables: Database["public"]["Tables"] & {
      frases_welcome: {
        Row: WelcomePhrase;
        Insert: { id?: number; frases?: string | null };
        Update: { id?: number; frases?: string | null };
        Relationships: [];
      };
    };
  };
};
type DashboardMember = {
  id: string;
  name: string;
  avatarUrl: string | null;
};

const welcomePhraseClient = supabase as SupabaseClient<WelcomePhraseDatabase>;

type DashboardPageProps = {
  onNavigate: (page: string) => void;
  onOpenDj: (djId: string) => void;
};

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getDjName(dj: DashboardDj) {
  return dj.artist_name || dj.full_name;
}

function isTaskOpen(status: string) {
  return !["completed", "complete", "done", "concluído", "concluido"].includes(
    status.trim().toLowerCase(),
  );
}

function getPaymentStatus(status: string | null) {
  if (!status) return "Sem status";
  const labels: Record<string, string> = {
    pending: "Pendente",
    pendente: "Pendente",
    partial: "Parcial",
    overdue: "Atrasado",
  };
  return labels[status.toLowerCase()] || status;
}

function getEventDateParts(value: string) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return {
    day: date.toLocaleDateString("pt-BR", { day: "2-digit" }),
    month: date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase(),
  };
}

function formatTaskDate(value: string) {
  const date = new Date(value);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (localDateKey(date) === localDateKey(today)) {
    return `Hoje, ${date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  }
  if (localDateKey(date) === localDateKey(tomorrow)) {
    return `Amanhã, ${date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  }
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

function buildMonthCalendar(reference: Date) {
  const year = reference.getFullYear();
  const month = reference.getMonth();
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const startWeekday = firstDayOfMonth.getDay();
  const totalDays = lastDayOfMonth.getDate();
  const todayKey = localDateKey(reference);

  const cells: Array<{
    key: string;
    day: number | null;
    dateKey: string | null;
    isToday: boolean;
  }> = [];

  for (let i = 0; i < startWeekday; i += 1) {
    cells.push({ key: `empty-start-${i}`, day: null, dateKey: null, isToday: false });
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const cellDate = new Date(year, month, day);
    const dateKey = localDateKey(cellDate);
    cells.push({
      key: dateKey,
      day,
      dateKey,
      isToday: dateKey === todayKey,
    });
  }

  const trailing = (7 - (cells.length % 7)) % 7;
  for (let i = 0; i < trailing; i += 1) {
    cells.push({ key: `empty-end-${i}`, day: null, dateKey: null, isToday: false });
  }

  const monthLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(reference);

  return { monthLabel, cells };
}

function ProfileAvatarButton({
  member,
  onClick,
  size = "md",
}: {
  member: DashboardMember;
  onClick: (id: string) => void;
  size?: "sm" | "md";
}) {
  const dimensions = size === "sm" ? "h-8 w-8 text-[10px]" : "h-10 w-10 text-xs";
  return (
    <button
      type="button"
      title={`Abrir perfil de ${member.name}`}
      aria-label={`Abrir perfil de ${member.name}`}
      onClick={() => onClick(member.id)}
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-zinc-950 bg-zinc-800 font-bold text-white shadow-md transition hover:z-20 hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${dimensions}`}
    >
      {member.avatarUrl ? (
        <img src={member.avatarUrl} alt={member.name} className="h-full w-full object-cover" />
      ) : (
        initials(member.name)
      )}
    </button>
  );
}

function useElementSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const updateSize = () => setSize({ width: element.offsetWidth, height: element.offsetHeight });
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, size] as const;
}

/**
 * Recorte inferior direito dos 3 cards superiores
 */
function bottomRightNotchPath(
  width: number,
  height: number,
  radius: number,
  notchWidth: number,
  notchHeight: number,
  notchRadius: number,
) {
  return [
    `M${radius} 0`,
    `H${width - radius}`,
    `A${radius} ${radius} 0 0 1 ${width} ${radius}`,
    `V${height - notchHeight - notchRadius}`,
    `A${notchRadius} ${notchRadius} 0 0 1 ${width - notchRadius} ${height - notchHeight}`,
    `H${width - notchWidth + notchRadius}`,
    `A${notchRadius} ${notchRadius} 0 0 0 ${width - notchWidth} ${height - notchHeight + notchRadius}`,
    `V${height - notchRadius}`,
    `A${notchRadius} ${notchRadius} 0 0 1 ${width - notchWidth - notchRadius} ${height}`,
    `H${radius}`,
    `A${radius} ${radius} 0 0 1 0 ${height - radius}`,
    `V${radius}`,
    `A${radius} ${radius} 0 0 1 ${radius} 0`,
    "Z",
  ].join(" ");
}

/**
 * Recorte duplo na base do card maior em destaque:
 * - Recorte inferior esquerdo: Chat com a IA (Assistente UNK)
 * - Recorte inferior direito: Pílula vertical com ações de envio/agenda
 */
function steppedAgendaPath(
  width: number,
  height: number,
  radius: number,
  leftBoxWidth: number,
  leftBoxHeight: number,
  rightPillWidth: number,
  rightPillHeight: number,
  notchRadius: number,
) {
  return [
    `M${radius} 0`,
    `H${width - radius}`,
    `A${radius} ${radius} 0 0 1 ${width} ${radius}`,
    `V${height - rightPillHeight - notchRadius}`,
    `A${notchRadius} ${notchRadius} 0 0 1 ${width - notchRadius} ${height - rightPillHeight}`,
    `H${width - rightPillWidth + notchRadius}`,
    `A${notchRadius} ${notchRadius} 0 0 0 ${width - rightPillWidth} ${height - rightPillHeight + notchRadius}`,
    `V${height - notchRadius}`,
    `A${notchRadius} ${notchRadius} 0 0 1 ${width - rightPillWidth - notchRadius} ${height}`,
    `H${leftBoxWidth + notchRadius}`,
    `A${notchRadius} ${notchRadius} 0 0 1 ${leftBoxWidth} ${height - notchRadius}`,
    `V${height - leftBoxHeight + notchRadius}`,
    `A${notchRadius} ${notchRadius} 0 0 0 ${leftBoxWidth - notchRadius} ${height - leftBoxHeight}`,
    `H${radius}`,
    `A${radius} ${radius} 0 0 1 0 ${height - leftBoxHeight - radius}`,
    `V${radius}`,
    `A${radius} ${radius} 0 0 1 ${radius} 0`,
    "Z",
  ].join(" ");
}

function NotchCard({
  children,
  className = "",
  gradientId,
  notch,
  notchRadius = 16,
  notchWidthRatio = 0.36,
  notchContent,
}: {
  children: ReactNode;
  className?: string;
  gradientId: string;
  notch: { width: number; height: number };
  notchRadius?: number;
  notchWidthRatio?: number;
  notchContent: ReactNode;
}) {
  const [ref, { width, height }] = useElementSize();
  const notchWidth = Math.round(Math.min(Math.max(notch.width, width * notchWidthRatio), 165));
  const path =
    width > 0 && height > 0
      ? bottomRightNotchPath(width, height, 28, notchWidth, notch.height, notchRadius)
      : "";

  return (
    <div ref={ref} className={`group relative ${className}`}>
      {path && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 backdrop-blur-[28px] backdrop-saturate-[140%]"
          style={{
            clipPath: `path('${path}')`,
            filter: "drop-shadow(0 18px 34px rgba(0, 0, 0, 0.55))",
          }}
        >
          <svg width={width} height={height} className="absolute inset-0">
            <defs>
              <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1d1d20" />
                <stop offset="100%" stopColor="#0f0f11" />
              </linearGradient>
            </defs>
            <path
              d={path}
              fill={`url(#${gradientId})`}
              stroke="rgba(255,255,255,0.14)"
              strokeWidth={1.25}
            />
          </svg>
        </div>
      )}
      <div className="relative z-10 h-full overflow-hidden rounded-[28px]">{children}</div>
      <div
        className="absolute bottom-0 right-0 z-10 pl-2 pt-2"
        style={{ width: notchWidth, height: notch.height }}
      >
        {notchContent}
      </div>
    </div>
  );
}

function TopSummaryCard({
  gradientId,
  icon,
  badgeText,
  eyebrow,
  title,
  subtitle,
  actionLabel,
  onAction,
  members,
  onMemberClick,
  paymentItems,
  showAllPayments,
}: {
  gradientId: string;
  icon: ReactNode;
  badgeText: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
  members?: DashboardMember[];
  onMemberClick?: (id: string) => void;
  paymentItems?: DashboardPayment[];
  showAllPayments?: boolean;
}) {
  return (
    <NotchCard
      gradientId={gradientId}
      notch={{ width: 118, height: 44 }}
      className="h-[205px] transition-transform duration-200 hover:-translate-y-0.5 lg:h-[220px]"
      notchContent={
        <button
          type="button"
          onClick={onAction}
          className="flex h-full w-full items-center justify-center gap-1 rounded-full bg-zinc-100 px-3 text-[11px] font-bold text-zinc-950 shadow-md transition hover:bg-white"
        >
          <span>{actionLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      }
    >
      <div className="relative flex h-full flex-col justify-between p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="unk-liquid-tile flex h-9 w-9 items-center justify-center rounded-xl text-zinc-100">
            {icon}
          </span>
          <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-200">
            {badgeText}
          </span>
        </div>

        {members && onMemberClick ? (
          <div className="my-1 flex items-center gap-1.5 overflow-x-auto py-0.5">
            {members.length > 0 ? (
              <div className="flex items-center -space-x-2">
                {members.slice(0, 7).map((member) => (
                  <ProfileAvatarButton key={member.id} member={member} onClick={onMemberClick} />
                ))}
                {members.length > 7 && (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-zinc-950 bg-zinc-800 text-[11px] font-bold text-zinc-200">
                    +{members.length - 7}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs text-zinc-400">Nenhum registro ainda</span>
            )}
          </div>
        ) : (
          paymentItems && (
            <div className="my-1 space-y-1.5 overflow-y-auto pr-1">
              {paymentItems.slice(0, showAllPayments ? paymentItems.length : 2).map((payment) => (
                <div
                  key={payment.id}
                  className="unk-liquid-tile flex items-center justify-between gap-2 rounded-xl px-2.5 py-1 text-[10px]"
                >
                  <span className="min-w-0 truncate font-medium text-zinc-100">
                    {payment.event_name}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-zinc-300">
                    {getPaymentStatus(payment.payment_status)} ·{" "}
                    <strong className="font-semibold text-amber-300">
                      {payment.cache_value !== null ? formatCurrency(payment.cache_value) : "—"}
                    </strong>
                  </span>
                </div>
              ))}
              {paymentItems.length === 0 && (
                <p className="text-xs text-zinc-400">Nenhum pagamento pendente</p>
              )}
            </div>
          )
        )}

        <div className="max-w-[65%]">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-400">
            {eyebrow}
          </p>
          <h2 className="mt-0.5 truncate text-base font-bold tracking-tight text-white">{title}</h2>
          <p className="mt-0.5 truncate text-[11px] text-zinc-400">{subtitle}</p>
        </div>
      </div>
    </NotchCard>
  );
}

/**
 * Card maior em destaque (Agenda & Pendências de compromissos):
 * - Recorte inferior esquerdo: Chat com a IA (Assistente UNK)
 * - Recorte inferior direito: Pílula vertical com envio para IA + atalho da agenda
 */
function AgendaFeaturedCompositeCard({
  mainContent,
  aiChatContent,
  rightVerticalPill,
  className = "",
}: {
  mainContent: ReactNode;
  aiChatContent: ReactNode;
  rightVerticalPill: ReactNode;
  className?: string;
}) {
  const [ref, { width, height }] = useElementSize();
  const isDesktop = width >= 440;

  const notchRadius = 16;
  const rightPillWidth = 58;
  const rightPillHeight = Math.min(200, Math.max(146, height * 0.44));
  const leftBoxHeight = Math.min(134, Math.max(112, height * 0.29));
  const leftBoxWidth = Math.max(250, width - rightPillWidth - 36);

  const path =
    isDesktop && width > 0 && height > 0
      ? steppedAgendaPath(
          width,
          height,
          28,
          leftBoxWidth,
          leftBoxHeight,
          rightPillWidth,
          rightPillHeight,
          notchRadius,
        )
      : "";

  return (
    <div
      ref={ref}
      className={`relative min-h-[430px] lg:min-h-[450px] ${
        isDesktop ? "block" : "flex flex-col gap-3"
      } ${className}`}
    >
      {path ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 backdrop-blur-[28px] backdrop-saturate-[140%]"
          style={{
            clipPath: `path('${path}')`,
            filter: "drop-shadow(0 22px 40px rgba(0, 0, 0, 0.6))",
          }}
        >
          <svg width={width} height={height} className="absolute inset-0">
            <defs>
              <linearGradient id="agenda-liquid-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1d1d20" />
                <stop offset="100%" stopColor="#0f0f11" />
              </linearGradient>
            </defs>
            <path
              d={path}
              fill="url(#agenda-liquid-grad)"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth={1.25}
            />
          </svg>
        </div>
      ) : (
        <div
          aria-hidden
          className="unk-liquid-glass pointer-events-none absolute inset-0 rounded-[28px]"
        />
      )}

      {/* Conteúdo da Agenda & Pendências de compromissos */}
      <div
        className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6"
        style={
          isDesktop
            ? { paddingBottom: leftBoxHeight + 20, paddingRight: rightPillWidth + 18 }
            : undefined
        }
      >
        {mainContent}
      </div>

      {/* Recorte inferior esquerdo: Chat com a IA (estilo liquid claro como na referência) */}
      <div
        className={`relative z-10 flex flex-col justify-between rounded-[24px] border border-white/40 bg-zinc-100/95 px-4 py-3 text-zinc-950 shadow-2xl backdrop-blur-xl ${
          isDesktop ? "absolute bottom-0 left-0" : "mx-3"
        }`}
        style={
          isDesktop
            ? {
                width: leftBoxWidth - 10,
                height: leftBoxHeight - 10,
              }
            : undefined
        }
      >
        {aiChatContent}
      </div>

      {/* Recorte inferior direito: Pílula vertical */}
      <div
        className={`z-10 ${isDesktop ? "absolute bottom-0 right-0 pl-2 pt-2" : "mx-3 mb-3"}`}
        style={
          isDesktop
            ? {
                width: rightPillWidth,
                height: rightPillHeight,
              }
            : undefined
        }
      >
        <div className="flex h-full w-full flex-row items-center justify-around rounded-full border border-white/40 bg-zinc-100/95 py-2 text-zinc-900 shadow-2xl backdrop-blur-xl sm:flex-col">
          {rightVerticalPill}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage({ onNavigate, onOpenDj }: DashboardPageProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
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

  // Atualiza data e hora do tophead em tempo real
  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = new Date();
      setNow(current);
      const nextKey = localDateKey(current);
      setPhraseDateKey((prev) => (prev === nextKey ? prev : nextKey));
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadNotifications() {
      if (!user?.id) {
        setNotifications([]);
        setNotificationsLoading(false);
        return;
      }

      setNotificationsLoading(true);
      setNotificationsError("");
      const { data, error } = await supabase
        .from("notifications")
        .select("id, title, message, created_at, is_read")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (!active) return;
      if (error) {
        console.error("Não foi possível carregar as notificações:", error);
        setNotificationsError("Não foi possível carregar as notificações.");
        setNotifications([]);
      } else {
        setNotifications(data ?? []);
      }
      setNotificationsLoading(false);
    }

    void loadNotifications();
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    setWelcomePhrase(null);
    setWelcomePhraseError("");

    async function loadWelcomePhrase() {
      const { data, error } = await welcomePhraseClient.from("frases_welcome").select("id, frases");

      if (!active) return;
      if (error) {
        console.error("Não foi possível carregar a frase do dia:", error);
        setWelcomePhraseError("Não foi possível carregar a frase do dia.");
        return;
      }

      const phrases = (data ?? []).filter(
        (row): row is WelcomePhrase & { frases: string } =>
          typeof row.frases === "string" && row.frases.trim().length > 0,
      );
      if (phrases.length === 0) {
        setWelcomePhraseError("Nenhuma frase cadastrada para exibir.");
        return;
      }

      const storageKey = `unk-welcome-phrase:${user?.id}:${phraseDateKey}`;
      let savedPhraseId: number | null = null;
      try {
        const savedValue = window.localStorage.getItem(storageKey);
        const parsedValue = savedValue === null ? NaN : Number(savedValue);
        if (Number.isSafeInteger(parsedValue)) savedPhraseId = parsedValue;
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
          window.localStorage.setItem(storageKey, String(phrase.id));
        } catch (storageError) {
          console.error("Não foi possível salvar a frase diária:", storageError);
        }
      }
      setWelcomePhrase(phrase.frases.trim());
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

      const today = localDateKey(new Date());
      const [djResult, artistResult, eventResult, paymentResult, taskResult] = await Promise.all([
        supabase
          .from("djs")
          .select("id, artist_name, full_name, genre, avatar_url")
          .order("artist_name"),
        supabase
          .from("artist_intakes")
          .select("id, artist_name, genre, artist_user_id")
          .eq("created_by", user.id)
          .order("artist_name"),
        supabase
          .from("admin_events")
          .select("id, event_name, event_date, event_time, location, dj_id", {
            count: "exact",
          })
          .eq("user_id", user.id)
          .gte("event_date", today)
          .order("event_date")
          .limit(12),
        supabase
          .from("admin_events")
          .select("id, event_name, event_date, cache_value, payment_status", {
            count: "exact",
          })
          .eq("user_id", user.id)
          .in("payment_status", ["pending", "partial", "overdue", "pendente"])
          .order("event_date")
          .limit(5),
        supabase
          .from("agenda_items")
          .select("id, title, date, status, category")
          .eq("user_id", user.id)
          .order("date")
          .limit(500),
      ]);

      if (!active) return;
      const failedResult = [djResult, artistResult, eventResult, paymentResult, taskResult].find(
        (result) => result.error,
      );
      if (failedResult?.error) {
        console.error("Não foi possível carregar os dados do dashboard:", failedResult.error);
        setLoadError("Não foi possível carregar os dados do workspace. Tente novamente.");
        setIsLoading(false);
        return;
      }

      const eventRows = eventResult.data ?? [];
      let djByEventId = new Map<string, string>();
      if (eventRows.length) {
        const { data: associations, error: associationError } = await supabase
          .from("event_djs")
          .select("event_id, dj_id")
          .in(
            "event_id",
            eventRows.map((event) => event.id),
          );
        if (!active) return;
        if (associationError) {
          console.error(
            "Não foi possível carregar os DJs associados aos eventos:",
            associationError,
          );
          setLoadError("Não foi possível carregar os dados do workspace. Tente novamente.");
          setIsLoading(false);
          return;
        }
        djByEventId = new Map(
          (associations ?? []).map((association) => [association.event_id, association.dj_id]),
        );
      }

      const artistRows = artistResult.data ?? [];
      const artistProfileIds = [
        ...new Set(
          artistRows
            .map((artist) => artist.artist_user_id)
            .filter((id): id is string => Boolean(id)),
        ),
      ];
      let avatarByProfileId = new Map<string, string | null>();
      if (artistProfileIds.length) {
        const { data: profiles, error: profileError } = await supabase
          .from("profiles")
          .select("id, avatar_url")
          .in("id", artistProfileIds);
        if (!active) return;
        if (profileError) {
          console.error("Não foi possível carregar os avatares dos artistas:", profileError);
        } else {
          avatarByProfileId = new Map(profiles.map((profile) => [profile.id, profile.avatar_url]));
        }
      }
      if (!active) return;

      setDjs(djResult.data ?? []);
      setArtists(
        artistRows.map((artist) => ({
          ...artist,
          avatar_url: artist.artist_user_id
            ? (avatarByProfileId.get(artist.artist_user_id) ?? null)
            : null,
        })),
      );
      setEvents(
        eventRows.map((event) => ({
          ...event,
          dj_id: event.dj_id || djByEventId.get(event.id) || null,
        })),
      );
      setEventCount(eventResult.count ?? 0);
      setPayments(paymentResult.data ?? []);
      setPaymentCount(paymentResult.count ?? 0);
      setTasks(
        (taskResult.data ?? []).filter(
          (task) => task.category?.toLowerCase() !== "note" && isTaskOpen(task.status),
        ),
      );
      setIsLoading(false);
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
  const tasksDueToday = tasks.filter((task) => localDateKey(new Date(task.date)) === todayKey);
  const overdueTasks = tasks.filter((task) => localDateKey(new Date(task.date)) < todayKey);
  const futureTasks = tasks.filter((task) => localDateKey(new Date(task.date)) > todayKey);
  const pendingCommitments = [...overdueTasks, ...futureTasks];

  const { monthLabel, cells: calendarCells } = buildMonthCalendar(now);
  const eventsByDate = new Map<string, DashboardEvent[]>();
  for (const ev of events) {
    const key = ev.event_date.slice(0, 10);
    const list = eventsByDate.get(key) ?? [];
    list.push(ev);
    eventsByDate.set(key, list);
  }

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      const { error } = await signOut();
      if (error) {
        toast.error("Não foi possível sair da conta.", { description: error.message });
      }
    } catch (error) {
      toast.error("Não foi possível sair da conta.", {
        description: error instanceof Error ? error.message : "Tente novamente.",
      });
    } finally {
      setIsSigningOut(false);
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

  if (isLoading) {
    return (
      <div className="p-5 text-zinc-100 sm:p-8">
        <div
          role="status"
          className="unk-liquid-glass flex min-h-24 items-center gap-3 rounded-[28px] p-6"
        >
          <Loader2 className="h-5 w-5 animate-spin text-zinc-200" />
          <span className="text-sm text-zinc-300">Carregando dados do workspace...</span>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="p-5 text-zinc-100 sm:p-8">
        <div
          role="alert"
          className="unk-liquid-glass mx-auto flex max-w-2xl items-center gap-3 rounded-[28px] p-6 text-sm text-zinc-200"
        >
          <Clock3 className="h-5 w-5 shrink-0 text-rose-400" />
          <span>{loadError}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-full overflow-x-hidden bg-transparent p-3 text-zinc-100">
      <div className="mx-auto flex min-h-[calc(100vh-24px)] max-w-[1440px] flex-col gap-3 rounded-[32px] border border-white/[0.05] bg-[#0a0a0b] p-3">
        {/* TOPBAR: Saudação à esquerda + Data/Hora do dia e botões circulares à direita */}
        <header className="relative flex flex-col gap-3 rounded-[28px] border border-white/[0.06] bg-[linear-gradient(150deg,#1d1d20,#0f0f11)] px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                {greeting}, {greetingName}
              </h1>
              {welcomePhrase ? (
                <span className="line-clamp-1 text-xs text-zinc-400">{welcomePhrase}</span>
              ) : (
                welcomePhraseError && (
                  <span role="status" className="text-xs text-rose-300">
                    {welcomePhraseError}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Data e hora local */}
            <div className="flex h-11 items-center gap-2.5 rounded-full border border-white/[0.05] bg-black/40 px-4 text-xs font-semibold text-zinc-100">
              <CalendarDays className="h-4 w-4 text-zinc-300" />
              <span className="capitalize">{dateLabel}</span>
              <span className="text-zinc-500">·</span>
              <Clock3 className="h-3.5 w-3.5 text-zinc-400" />
              <span className="font-mono tabular-nums text-white">{timeLabel}</span>
            </div>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  title="Notificações"
                  aria-label="Notificações"
                  className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-zinc-950 shadow-sm transition hover:bg-amber-50"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.some((notification) => !notification.is_read) && (
                    <span
                      aria-label="Notificações não lidas"
                      className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-amber-100 bg-rose-500"
                    />
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-[calc(100vw-1.5rem)] max-w-sm border-white/10 bg-[#111113] p-0 text-zinc-100 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <h2 className="text-sm font-semibold">Notificações</h2>
                  <span className="text-xs text-zinc-500">Recentes</span>
                </div>
                <div className="max-h-[min(60vh,24rem)] overflow-y-auto">
                  {notificationsLoading ? (
                    <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-zinc-400">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Carregando notificações...
                    </div>
                  ) : notificationsError ? (
                    <p role="alert" className="px-4 py-8 text-center text-sm text-rose-300">
                      {notificationsError}
                    </p>
                  ) : notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-zinc-400">
                      Você não tem notificações.
                    </p>
                  ) : (
                    notifications.map((notification) => (
                      <article
                        key={notification.id}
                        className="border-b border-white/[0.06] px-4 py-3 last:border-0"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-sm font-medium text-zinc-100">
                            {notification.title}
                          </h3>
                          {!notification.is_read && (
                            <span
                              aria-label="Não lida"
                              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-300"
                            />
                          )}
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-zinc-400">
                          {notification.message}
                        </p>
                        <time
                          dateTime={notification.created_at}
                          className="mt-2 block text-[11px] text-zinc-500"
                        >
                          {new Date(notification.created_at).toLocaleString("pt-BR", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </time>
                      </article>
                    ))
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <button
              type="button"
              title={isSigningOut ? "Saindo..." : "Sair"}
              aria-label={isSigningOut ? "Saindo..." : "Sair"}
              disabled={isSigningOut}
              onClick={() => void handleSignOut()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-200 text-zinc-950 shadow-sm transition hover:bg-rose-100 disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* LINHA 1: 3 cards superiores Liquid Glass com recorte inferior direito */}
        <section aria-label="Resumo do workspace" className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <TopSummaryCard
            gradientId="liquid-card-djs"
            icon={<Headphones className="h-4 w-4 text-zinc-100" />}
            badgeText={`${djs.length} DJS`}
            eyebrow="CASTING ATIVO"
            title="DJs no casting"
            subtitle={
              djs.length ? djs.slice(0, 2).map(getDjName).join(" · ") : "Nenhum DJ cadastrado"
            }
            actionLabel="Detalhes"
            onAction={() => onNavigate("DJs")}
            members={djs.map((dj) => ({
              id: dj.id,
              name: getDjName(dj),
              avatarUrl: dj.avatar_url,
            }))}
            onMemberClick={onOpenDj}
          />

          <TopSummaryCard
            gradientId="liquid-card-artists"
            icon={<Disc3 className="h-4 w-4 text-zinc-100" />}
            badgeText={`${artists.length} ARTISTAS`}
            eyebrow="DESENVOLVIMENTO"
            title="Artistas acompanhados"
            subtitle={
              artists.length
                ? artists
                    .slice(0, 2)
                    .map((artist) => artist.artist_name)
                    .join(" · ")
                : "Nenhum artista acompanhado"
            }
            actionLabel="Detalhes"
            onAction={() => onNavigate("Artistas")}
            members={artists.map((artist) => ({
              id: artist.id,
              name: artist.artist_name,
              avatarUrl: artist.avatar_url,
            }))}
            onMemberClick={(id) =>
              void navigate({
                to: "/admin/artistas/$intakeId",
                params: { intakeId: id },
              })
            }
          />

          <TopSummaryCard
            gradientId="liquid-card-payments"
            icon={<Wallet className="h-4 w-4 text-zinc-100" />}
            badgeText={`${paymentCount} PENDÊNCIAS`}
            eyebrow="FINANCEIRO"
            title="Pendências financeiras"
            subtitle={
              paymentCount > 0
                ? `${paymentCount} evento(s) aguardando quitação`
                : "Tudo em dia no financeiro"
            }
            actionLabel={showAllPayments ? "Resumir" : "Detalhes"}
            onAction={() => setShowAllPayments((prev) => !prev)}
            paymentItems={payments}
            showAllPayments={showAllPayments}
          />
        </section>

        {/* LINHA 2: 2/3 Agenda & Pendências de compromissos + 1/3 Calendário de eventos */}
        <main className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {/* Card maior em destaque: Minha Agenda & Pendências de tarefas/compromissos */}
          <AgendaFeaturedCompositeCard
            className="lg:col-span-2"
            mainContent={
              <div className="flex h-full flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-400">
                      COMPROMISSOS &amp; TAREFAS
                    </p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
                      Minha agenda &amp; pendências
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate("Agenda")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-zinc-100 backdrop-blur-md transition hover:bg-white/[0.12]"
                  >
                    Abrir agenda
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {/* Coluna 1: Compromissos de hoje */}
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                      Hoje · {tasksDueToday.length}
                    </p>
                    {tasksDueToday.slice(0, 4).map((task) => (
                      <div
                        key={task.id}
                        className="unk-liquid-tile flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Clock3 className="h-4 w-4 shrink-0 text-sky-300" />
                          <span className="truncate text-xs font-medium text-white">
                            {task.title}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-lg border border-white/10 bg-black/30 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                          {formatTaskDate(task.date)}
                        </span>
                      </div>
                    ))}
                    {tasksDueToday.length === 0 && (
                      <div className="unk-liquid-tile flex min-h-[126px] flex-col items-center justify-center rounded-2xl border-dashed px-4 text-center">
                        <CheckCircle2 className="mb-2 h-5 w-5 text-emerald-400" />
                        <strong className="text-xs font-semibold text-white">Dia livre</strong>
                        <span className="mt-1 text-[11px] text-zinc-400">
                          Nenhum compromisso vence hoje.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Coluna 2: Pendências (atrasadas e próximos compromissos a fazer) */}
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                      Pendências a fazer · {pendingCommitments.length}
                    </p>
                    {pendingCommitments.slice(0, 4).map((task) => {
                      const isOverdue = localDateKey(new Date(task.date)) < todayKey;
                      return (
                        <div
                          key={task.id}
                          className="unk-liquid-tile flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                isOverdue ? "bg-rose-400" : "bg-amber-300"
                              }`}
                            />
                            <span className="truncate text-xs text-zinc-100">{task.title}</span>
                          </div>
                          <span
                            className={`shrink-0 text-[10px] font-semibold ${
                              isOverdue ? "text-rose-300" : "text-zinc-400"
                            }`}
                          >
                            {formatTaskDate(task.date)}
                          </span>
                        </div>
                      );
                    })}
                    {pendingCommitments.length === 0 && (
                      <div className="unk-liquid-tile flex min-h-[126px] items-center justify-center rounded-2xl border-dashed px-4 text-center text-xs text-zinc-400">
                        Nenhuma pendência de compromisso registrada.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            }
            aiChatContent={
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-white">
                      <Sparkles className="h-3 w-3 text-lime-300" />
                      Assistente UNK
                    </span>
                    <div className="hidden flex-wrap gap-1 xl:flex">
                      {["Resuma meu dia", "O que atrasou?", "Prioridades"].map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => answerAssistant(suggestion)}
                          className="rounded-full bg-zinc-900/10 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-700 transition hover:bg-zinc-900 hover:text-white"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] font-bold text-zinc-600">
                    {tasks.length} abertas
                  </span>
                </div>

                {assistantAnswer ? (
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
                ) : (
                  <input
                    value={assistantPrompt}
                    onChange={(event) => setAssistantPrompt(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        answerAssistant(assistantPrompt);
                      }
                    }}
                    aria-label="Pergunte à IA sobre sua agenda"
                    placeholder="Pergunte sobre seus compromissos, pendências ou eventos..."
                    className="w-full rounded-xl border border-zinc-900/15 bg-white/80 px-3 py-1.5 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-zinc-900/40 focus:outline-none"
                  />
                )}
              </>
            }
            rightVerticalPill={
              <>
                <button
                  type="button"
                  title="Enviar pergunta para a IA"
                  aria-label="Enviar pergunta para a IA"
                  onClick={() => answerAssistant(assistantPrompt || "Resuma meu dia")}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-white shadow-sm transition hover:scale-105"
                >
                  <Send className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  title="Ver prioridades"
                  aria-label="Ver prioridades"
                  onClick={() => answerAssistant("Prioridades")}
                  className="text-zinc-700 transition hover:scale-110 hover:text-zinc-950"
                >
                  <Sparkles className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  title="Abrir agenda completa"
                  aria-label="Abrir agenda completa"
                  onClick={() => onNavigate("Agenda")}
                  className="text-zinc-700 transition hover:scale-110 hover:text-zinc-950"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </>
            }
          />

          {/* Card direito: Agenda de eventos + Calendário */}
          <section className="relative flex min-h-[430px] flex-col justify-between overflow-hidden rounded-[28px] border border-white/[0.06] bg-[linear-gradient(150deg,#1d1d20,#0f0f11)] p-5 lg:col-span-1 lg:min-h-[450px]">
            {/* Botão circular + no canto superior direito */}
            <button
              type="button"
              title="Abrir agenda de eventos"
              aria-label="Abrir agenda de eventos"
              onClick={() => onNavigate("Agenda")}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 shadow-lg transition hover:scale-105 hover:bg-white"
            >
              <Plus className="h-5 w-5" strokeWidth={2.4} />
            </button>

            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                CALENDÁRIO · {monthLabel.toUpperCase()}
              </p>
              <h2 className="mt-1 pr-12 text-lg font-extrabold tracking-tight text-white">
                Agenda de eventos
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                {eventCount} {eventCount === 1 ? "evento futuro" : "eventos futuros"}
              </p>

              {/* Grade compacta de calendário mensal */}
              <div className="unk-liquid-tile mt-4 rounded-2xl p-3">
                <div className="grid grid-cols-7 gap-1 text-center font-mono text-[9px] font-bold uppercase text-zinc-500">
                  {["D", "S", "T", "Q", "Q", "S", "S"].map((weekday, idx) => (
                    <span key={`${weekday}-${idx}`}>{weekday}</span>
                  ))}
                </div>
                <div className="mt-1.5 grid grid-cols-7 gap-1 text-center">
                  {calendarCells.map((cell) => {
                    if (!cell.day || !cell.dateKey) {
                      return <span key={cell.key} className="h-7" />;
                    }
                    const dayEvents = eventsByDate.get(cell.dateKey) ?? [];
                    const hasEvents = dayEvents.length > 0;
                    const tooltip = hasEvents
                      ? dayEvents.map((ev) => ev.event_name).join(" · ")
                      : undefined;

                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => onNavigate("Agenda")}
                        title={tooltip}
                        className={`relative flex h-7 items-center justify-center rounded-lg text-[11px] font-medium transition ${
                          cell.isToday
                            ? "bg-zinc-100 font-bold text-zinc-950 shadow-sm"
                            : hasEvents
                              ? "border border-white/20 bg-white/[0.10] font-semibold text-white hover:bg-white/[0.18]"
                              : "text-zinc-300 hover:bg-white/[0.06]"
                        }`}
                      >
                        {cell.day}
                        {hasEvents && (
                          <span
                            className={`absolute bottom-0.5 h-1 w-1 rounded-full ${
                              cell.isToday ? "bg-zinc-950" : "bg-amber-300"
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Rodapé: Próximos eventos + leque de 3 mini-cards */}
            <div className="relative mt-4 flex items-end justify-between pt-2">
              <div className="min-w-0 pr-2">
                <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                  PRÓXIMOS EVENTOS
                </p>
                <p className="mt-1 truncate text-xs font-bold text-white">
                  {events[0]?.event_name || "Sem eventos próximos"}
                </p>
                {events[0]?.location && (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-zinc-400">
                    <MapPin className="h-3 w-3 shrink-0 text-zinc-400" />
                    <span className="truncate">{events[0].location}</span>
                  </p>
                )}
                <div className="mt-2 flex items-center -space-x-2">
                  {djs.slice(0, 3).map((dj) => (
                    <ProfileAvatarButton
                      key={dj.id}
                      size="sm"
                      member={{
                        id: dj.id,
                        name: getDjName(dj),
                        avatarUrl: dj.avatar_url,
                      }}
                      onClick={onOpenDj}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate("Agenda")}
                aria-label="Abrir agenda completa de eventos"
                className="relative h-24 w-36 shrink-0 text-left transition hover:scale-105"
              >
                {(events.length > 0
                  ? events
                  : [
                      {
                        id: "placeholder-1",
                        event_name: "Agenda vazia",
                        event_date: todayKey,
                        event_time: null,
                        location: "Cadastrar evento",
                        dj_id: null,
                      },
                    ]
                )
                  .slice(0, 3)
                  .map((ev, index, arr) => {
                    const slot = 3 - arr.length + index;
                    const rotations = [-18, -9, 2];
                    const offsets = ["bottom-2 right-10", "bottom-1 right-5", "-bottom-1 right-0"];
                    return (
                      <div
                        key={ev.id}
                        style={{ transform: `rotate(${rotations[slot]}deg)`, zIndex: index + 1 }}
                        className={`unk-liquid-glass absolute ${offsets[slot]} flex h-24 w-24 flex-col justify-between rounded-2xl p-2.5`}
                      >
                        <CalendarDays className="h-3.5 w-3.5 text-zinc-200" />
                        <div>
                          <p className="line-clamp-2 text-[10px] font-bold leading-tight text-white">
                            {ev.event_name}
                          </p>
                          <p className="mt-0.5 truncate text-[9px] text-zinc-400">
                            {getEventDateParts(ev.event_date).day}{" "}
                            {getEventDateParts(ev.event_date).month}
                          </p>
                        </div>
                      </div>
                    );
                  })}
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
