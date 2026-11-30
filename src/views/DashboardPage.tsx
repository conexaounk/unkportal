import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  LogOut,
  MapPin,
  Send,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toast } from "sonner";
import { useAuth } from "../contexts/auth";
import { supabase } from "../integrations/supabase/client";
import type { Database, Tables } from "../integrations/supabase/types";

type DashboardDj = Pick<Tables<"djs">, "id" | "artist_name" | "full_name" | "genre" | "avatar_url">;
type DashboardArtist = Pick<
  Tables<"artist_intakes">,
  "id" | "artist_name" | "genre" | "artist_user_id"
> & { avatar_url: string | null };
type DashboardTask = Pick<Tables<"agenda_items">, "id" | "title" | "date" | "status" | "category">;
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
    month: date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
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

function ProfileAvatarButton({
  member,
  onClick,
  large = false,
  darkBorder = false,
}: {
  member: DashboardMember;
  onClick: (id: string) => void;
  large?: boolean;
  darkBorder?: boolean;
}) {
  return (
    <button
      type="button"
      title={`Abrir perfil de ${member.name}`}
      aria-label={`Abrir perfil de ${member.name}`}
      onClick={() => onClick(member.id)}
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border font-bold transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
        darkBorder
          ? "border-zinc-900/20 bg-zinc-900 text-white hover:border-zinc-900/50"
          : "border-white/25 bg-zinc-800 text-white hover:border-white/60"
      } ${large ? "h-11 w-11 text-sm" : "h-9 w-9 text-xs"}`}
    >
      {member.avatarUrl ? (
        <img src={member.avatarUrl} alt="" className="h-full w-full object-cover" />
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
 * Recorte simples no canto inferior direito (usado nos 3 cards superiores)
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
 * Recorte duplo na base (formato de "T" invertido / degrau):
 * - Recorte inferior esquerdo para o card do Assistente UNK
 * - Recorte inferior direito para a pílula vertical de envio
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

/**
 * Card com recorte inferior direito. No wireframe a pílula ocupa ~metade da
 * largura do card, então a largura do recorte é proporcional (com mínimo/máximo).
 */
function NotchCard({
  children,
  className = "",
  notch,
  notchRadius = 14,
  notchWidthRatio = 0.52,
  notchContent,
}: {
  children: ReactNode;
  className?: string;
  notch: { width: number; height: number };
  notchRadius?: number;
  notchWidthRatio?: number;
  notchContent: ReactNode;
}) {
  const [ref, { width, height }] = useElementSize();
  const notchWidth = Math.round(Math.min(Math.max(notch.width, width * notchWidthRatio), 280));
  const path =
    width > 0 && height > 0
      ? bottomRightNotchPath(width, height, 24, notchWidth, notch.height, notchRadius)
      : "";

  return (
    <div ref={ref} className={`relative ${className}`}>
      {path && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 backdrop-blur-xl"
          style={{ clipPath: `path('${path}')` }}
        >
          <svg width={width} height={height} className="absolute inset-0">
            <path
              d={path}
              fill="rgba(255,255,255,0.10)"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth={1.75}
            />
          </svg>
        </div>
      )}
      <div className="relative z-10 h-full overflow-hidden rounded-[24px]">{children}</div>
      <div
        className="absolute bottom-0 right-0 z-10 pt-1.5 pl-1.5"
        style={{ width: notchWidth, height: notch.height }}
      >
        {notchContent}
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  count,
  actionLabel,
  onClick,
  members = [],
  onMemberClick,
  paymentItems,
  avatarOnly = false,
  hideSummary = false,
}: {
  label: string;
  count: number;
  actionLabel: string;
  onClick?: () => void;
  members?: DashboardMember[];
  onMemberClick?: (id: string) => void;
  paymentItems?: DashboardPayment[];
  avatarOnly?: boolean;
  hideSummary?: boolean;
}) {
  const [showAllPayments, setShowAllPayments] = useState(false);
  const handleActionClick = paymentItems
    ? () => setShowAllPayments((showAll) => !showAll)
    : onClick;

  return (
    <NotchCard
      notch={{ width: 136, height: 44 }}
      className="dashboard-card-lift h-[180px] lg:h-[clamp(180px,26vh,260px)]"
      notchContent={
        handleActionClick ? (
          <button
            type="button"
            onClick={handleActionClick}
            aria-expanded={paymentItems ? showAllPayments : undefined}
            className="flex h-full w-full items-center justify-center rounded-full bg-zinc-200 px-3 text-[11px] font-bold text-zinc-900 shadow-sm transition hover:bg-white"
          >
            {actionLabel}
          </button>
        ) : (
          <span className="flex h-full w-full items-center justify-center rounded-full bg-zinc-200 px-3 text-[11px] font-bold text-zinc-900">
            {actionLabel}
          </span>
        )
      }
    >
      {avatarOnly ? (
        onMemberClick && (
          <div className="flex h-full w-full items-center justify-center p-4 pb-12">
            <div className="flex max-h-full flex-wrap items-center justify-center gap-1 overflow-y-auto py-1">
              {members.map((member) => (
                <ProfileAvatarButton
                  key={member.id}
                  member={member}
                  onClick={onMemberClick}
                  large
                />
              ))}
            </div>
          </div>
        )
      ) : (
        <div className="relative flex h-full flex-col justify-between p-4 pb-12">
          {!hideSummary && (
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-300">
                {label}
              </span>
              <strong className="font-mono text-lg tabular-nums text-white">{count}</strong>
            </div>
          )}

          {paymentItems && (
            <div className="mt-1 w-full space-y-0.5 text-left">
              {paymentItems.slice(0, showAllPayments ? paymentItems.length : 2).map((payment) => (
                <div
                  key={payment.id}
                  className="flex min-h-4 items-center justify-between gap-1.5 rounded-lg bg-zinc-950/45 px-2 py-0.5 text-[9px] leading-tight"
                >
                  <span className="min-w-0 truncate font-medium text-zinc-100">
                    {payment.event_name}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-[9px] text-zinc-300">
                    {getPaymentStatus(payment.payment_status)} ·{" "}
                    <strong className="font-semibold text-amber-200">
                      {payment.cache_value !== null ? formatCurrency(payment.cache_value) : "—"}
                    </strong>
                  </span>
                </div>
              ))}
              {paymentItems.length === 0 && (
                <p className="py-3 text-center text-[11px] text-zinc-300">
                  Nenhum pagamento pendente
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </NotchCard>
  );
}

/**
 * Container composto da seção inferior esquerda (ocupa 2 das 3 colunas):
 * - Card principal com recorte duplo na base ("Agenda do dia")
 * - Card do "Assistente UNK" quase na largura toda, no recorte inferior esquerdo
 * - Pílula vertical ALTA e estreita no recorte inferior direito (botão Send)
 * - Entre os dois recortes sobra só uma "perna" fina do card principal (como no wireframe)
 *
 * O modo desktop depende só da largura medida do container (não de breakpoint de
 * viewport), para o fundo recortado e o posicionamento absoluto nunca divergirem.
 */
function AgendaCompositeSection({
  mainContent,
  assistantContent,
  onSendClick,
  className = "",
}: {
  mainContent: ReactNode;
  assistantContent: ReactNode;
  onSendClick: () => void;
  className?: string;
}) {
  const [ref, { width, height }] = useElementSize();
  const isDesktop = width >= 420;

  const notchRadius = 12;
  const rightPillWidth = 66;
  const legWidth = notchRadius * 2 + 8; // perna fina entre o assistente e a pílula
  const rightPillHeight = Math.min(240, Math.max(120, height * 0.42)); // ~45% do card no wireframe
  const leftBoxHeight = Math.min(136, Math.max(100, height * 0.24)); // ~24% do card no wireframe
  const leftBoxWidth = Math.max(240, width - rightPillWidth - legWidth);

  const path =
    isDesktop && width > 0 && height > 0
      ? steppedAgendaPath(
          width,
          height,
          24,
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
      className={`dashboard-card-lift dashboard-agenda relative min-h-[540px] lg:min-h-[clamp(500px,56vh,660px)] ${
        isDesktop ? "block" : "flex flex-col gap-3"
      } ${className}`}
    >
      {/* Fundo recortado do card principal ("Agenda do dia") */}
      {path ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 backdrop-blur-xl"
          style={{ clipPath: `path('${path}')` }}
        >
          <svg width={width} height={height} className="absolute inset-0">
            <path
              d={path}
              fill="rgba(255,255,255,0.10)"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth={1.75}
            />
          </svg>
        </div>
      ) : (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[24px] border border-white/20 bg-white/[0.10] backdrop-blur-xl"
        />
      )}

      {/* Conteúdo principal ("Agenda do dia") */}
      <div
        className="dashboard-agenda-content relative z-10 p-5 sm:p-6"
        style={isDesktop ? { paddingBottom: leftBoxHeight + 16 } : undefined}
      >
        {mainContent}
      </div>

      {/* Assistente UNK: encaixado no recorte inferior esquerdo */}
      <div
        className={`relative z-10 rounded-[22px] border border-white/20 bg-white/[0.12] p-3.5 backdrop-blur-xl ${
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
        {assistantContent}
      </div>

      {/* Pílula vertical alta encaixada no recorte inferior direito */}
      <div
        className={`z-10 ${isDesktop ? "absolute bottom-0 right-0 pl-2 pt-2" : "relative mx-3 mb-3 h-12"}`}
        style={
          isDesktop
            ? {
                width: rightPillWidth,
                height: rightPillHeight,
              }
            : undefined
        }
      >
        <button
          type="button"
          onClick={onSendClick}
          aria-label="Consultar dados do workspace"
          className="flex h-full w-full items-center justify-center rounded-full bg-zinc-200 text-zinc-900 shadow-md transition hover:bg-white"
        >
          <Send className="h-5 w-5" />
        </button>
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
  const [payments, setPayments] = useState<DashboardPayment[]>([]);
  const [paymentCount, setPaymentCount] = useState(0);
  const [eventCount, setEventCount] = useState(0);
  const [phraseDateKey, setPhraseDateKey] = useState(() => localDateKey(new Date()));
  const [welcomePhrase, setWelcomePhrase] = useState<string | null>(null);
  const [welcomePhraseError, setWelcomePhraseError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [assistantAnswer, setAssistantAnswer] = useState("");

  useEffect(() => {
    const now = new Date();
    const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timeout = window.setTimeout(
      () => setPhraseDateKey(localDateKey(new Date())),
      Math.max(1000, nextDay.getTime() - now.getTime() + 100),
    );
    return () => window.clearTimeout(timeout);
  }, [phraseDateKey]);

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
          .limit(3),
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
  const localHour = new Date().getHours();
  const greeting =
    localHour >= 5 && localHour < 12 ? "Bom dia" : localHour < 18 ? "Boa tarde" : "Boa noite";
  const dateLabel = new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  })
    .format(new Date())
    .replace(".", "");
  const todayKey = localDateKey(new Date());
  const tasksDueToday = tasks.filter((task) => localDateKey(new Date(task.date)) === todayKey);
  const overdueTasks = tasks.filter((task) => localDateKey(new Date(task.date)) < todayKey);
  const futureTasks = tasks.filter((task) => localDateKey(new Date(task.date)) > todayKey);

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
          ? `Tarefas atrasadas: ${overdueTasks.map((task) => task.title).join("; ")}.`
          : "Não há tarefas atrasadas entre os itens carregados da agenda.",
      );
    } else if (normalized.includes("prior")) {
      const priorities = [
        ...overdueTasks.map((task) => task.title),
        ...tasksDueToday.map((task) => task.title),
      ].slice(0, 5);
      setAssistantAnswer(
        priorities.length
          ? `Prioridades encontradas nos seus registros: ${priorities.join("; ")}.`
          : "Não encontrei tarefas para hoje ou atrasos nos dados carregados.",
      );
    } else if (
      normalized.includes("resum") ||
      normalized.includes("dia") ||
      normalized.includes("agenda")
    ) {
      const nextEventNames = events.map((event) => event.event_name);
      setAssistantAnswer(
        `Hoje há ${tasksDueToday.length} tarefa(s) na agenda${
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
        "Posso consultar o resumo do dia, tarefas atrasadas ou prioridades da agenda. Use uma das sugestões.",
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
          <Loader2 className="h-5 w-5 animate-spin text-sky-400" />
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
    <div className="dashboard-page relative min-h-full overflow-x-hidden bg-transparent p-3 text-zinc-100 sm:p-5 lg:p-6">
      <div className="dashboard-content mx-auto flex max-w-[1440px] flex-col gap-3">
        {/* Topo: pílula de saudação à esquerda + cápsula [ pílula ] ( o ) ( o ) à direita */}
        <header className="dashboard-header flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3 px-1 py-1">
            <h1 className="inline-flex h-9 min-w-0 max-w-full shrink items-center rounded-full bg-zinc-200 px-5 text-sm font-bold tracking-tight text-zinc-900">
              <span className="truncate">
                {greeting}, {greetingName}
              </span>
            </h1>
            {welcomePhrase ? (
              <p
                className="line-clamp-1 min-w-0 text-xs text-zinc-300 sm:text-sm"
                style={{ fontFamily: "'Segoe Script', 'Brush Script MT', cursive" }}
              >
                {welcomePhrase}
              </p>
            ) : (
              welcomePhraseError && (
                <p role="status" className="text-xs text-rose-300">
                  {welcomePhraseError}
                </p>
              )
            )}
          </div>

          <div className="flex items-center justify-between gap-2 rounded-full border border-white/20 bg-zinc-900/90 p-1.5 sm:justify-start">
            <div className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-zinc-200 px-5 text-xs font-bold text-zinc-900 sm:flex-none">
              <CalendarDays className="h-4 w-4 text-zinc-800" />
              <span className="capitalize">{dateLabel}</span>
            </div>
            <button
              type="button"
              title="Abrir agenda"
              aria-label="Abrir agenda"
              onClick={() => onNavigate("Agenda")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-900 transition hover:bg-white"
            >
              <Bell className="h-4 w-4" />
            </button>
            <button
              type="button"
              title={isSigningOut ? "Saindo..." : "Sair"}
              aria-label={isSigningOut ? "Saindo..." : "Sair"}
              disabled={isSigningOut}
              onClick={() => void handleSignOut()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-900 transition hover:bg-white disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Linha 1: 3 colunas iguais, cada card com recorte inferior direito (pílula ~metade da largura) */}
        <section
          aria-label="Resumo do workspace"
          className="dashboard-summary grid grid-cols-1 gap-3 md:grid-cols-3"
        >
          <SummaryCard
            label="DJs no casting"
            count={djs.length}
            actionLabel="Ver DJs"
            avatarOnly
            members={djs.map((dj) => ({
              id: dj.id,
              name: getDjName(dj),
              avatarUrl: dj.avatar_url,
            }))}
            onMemberClick={onOpenDj}
            onClick={() => onNavigate("DJs")}
          />
          <SummaryCard
            label="Artistas acompanhados"
            count={artists.length}
            actionLabel="Ver artistas"
            avatarOnly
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
            onClick={() => onNavigate("Artistas")}
          />
          <SummaryCard
            label="Pendências financeiras"
            count={paymentCount}
            actionLabel="Ver pendências"
            hideSummary
            paymentItems={payments}
          />
        </section>

        {/*
          Linha 2: MESMO grid de 3 colunas da linha 1 (mesmo gap), então:
          - Agenda ocupa exatamente as colunas 1-2 (alinha com o fim do 2º card)
          - Eventos ocupa exatamente a coluna 3 (alinha com o 3º card)
        */}
        <main className="dashboard-lower-grid grid grid-cols-1 gap-3 lg:grid-cols-3">
          <AgendaCompositeSection
            className="lg:col-span-2"
            onSendClick={() => answerAssistant(assistantPrompt)}
            mainContent={
              <div className="dashboard-agenda-main flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-300">
                      Produção &amp; logística
                    </p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight text-white">
                      Agenda do dia
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate("Agenda")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-zinc-200 px-3.5 py-1.5 text-xs font-bold text-zinc-900 transition hover:bg-white"
                  >
                    Abrir agenda
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-300">
                      Hoje · {tasksDueToday.length}
                    </p>
                    {tasksDueToday.slice(0, 4).map((task) => (
                      <div
                        key={task.id}
                        className="dashboard-task-row flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-zinc-950/45 p-3"
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                          <span className="text-sm font-medium text-white">{task.title}</span>
                        </div>
                        <span className="ml-6 shrink-0 rounded-md bg-zinc-900 px-2 py-1 text-[11px] font-bold text-zinc-300 sm:ml-0">
                          {formatTaskDate(task.date)}
                        </span>
                      </div>
                    ))}
                    {tasksDueToday.length === 0 && (
                      <div className="flex min-h-32 flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-zinc-950/25 px-4 text-center">
                        <CheckCircle2 className="mb-2 h-6 w-6 text-emerald-400" />
                        <strong className="text-sm font-semibold text-white">Dia livre</strong>
                        <span className="mt-1 text-xs text-zinc-300">
                          Nenhuma tarefa vence hoje.
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-300">
                      Pendências
                    </p>
                    {[...overdueTasks, ...futureTasks].slice(0, 3).map((task) => (
                      <div
                        key={task.id}
                        className="dashboard-task-row flex items-center justify-between gap-2 rounded-2xl border border-white/15 bg-zinc-950/35 px-3 py-2.5"
                      >
                        <span className="min-w-0 truncate text-sm text-zinc-100">{task.title}</span>
                        <span className="shrink-0 text-[11px] font-bold text-zinc-300">
                          {formatTaskDate(task.date)}
                        </span>
                      </div>
                    ))}
                    {overdueTasks.length === 0 && futureTasks.length === 0 && (
                      <p className="rounded-2xl border border-dashed border-white/20 bg-zinc-950/25 px-4 py-10 text-center text-sm text-zinc-300">
                        Nenhuma pendência registrada.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            }
            assistantContent={
              <div className="flex h-full flex-col justify-between gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-3 py-1 text-[11px] font-bold text-white">
                      <Sparkles className="h-3.5 w-3.5 text-violet-300" />
                      Assistente UNK
                    </span>
                    <div className="hidden flex-wrap gap-1 xl:flex">
                      {["Resuma meu dia", "O que atrasou?", "Prioridades"].map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => answerAssistant(suggestion)}
                          className="rounded-full bg-zinc-950/50 px-2.5 py-0.5 text-[10px] font-medium text-zinc-200 transition hover:bg-zinc-900 hover:text-white"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] font-medium text-zinc-300">
                    {tasks.length} tarefas
                  </span>
                </div>

                {assistantAnswer ? (
                  <p
                    role="status"
                    className="line-clamp-2 rounded-xl bg-zinc-950/60 px-2.5 py-1.5 text-[11px] leading-snug text-zinc-100"
                  >
                    {assistantAnswer}
                  </p>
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
                    aria-label="Pergunte sobre sua agenda"
                    placeholder="Pergunte sobre agenda, eventos ou pendências..."
                    className="w-full rounded-xl border border-white/15 bg-zinc-950/55 px-3 py-1.5 text-xs text-white placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-white/40"
                  />
                )}
              </div>
            }
          />

          {/* Card inferior direito (coluna 3): sem recorte + título/subtítulo + botão redondo + leque de 3 cards */}
          <section className="dashboard-card-lift dashboard-events relative flex min-h-[540px] flex-col overflow-hidden rounded-[24px] border border-white/20 bg-zinc-900/90 p-5 sm:p-6 lg:col-span-1 lg:min-h-[clamp(500px,56vh,660px)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">Próximos eventos</h2>
                <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                  Agenda · {eventCount} {eventCount === 1 ? "futuro" : "futuros"}
                </p>
              </div>

              <button
                type="button"
                title="Ver agenda completa"
                aria-label="Ver agenda completa"
                onClick={() => onNavigate("Agenda")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-900 shadow-sm transition hover:bg-white"
              >
                <ArrowUpRight className="h-5 w-5" />
              </button>
            </div>

            <div className="dashboard-event-deck relative mt-auto h-[370px]">
              {events.length === 0 && (
                <div className="absolute inset-x-0 bottom-10 text-center">
                  <CalendarDays className="mx-auto mb-2 h-6 w-6 text-amber-400" />
                  <strong className="text-sm font-semibold text-white">Nenhum evento futuro</strong>
                  <span className="mt-1 block text-xs text-zinc-400">
                    Os eventos cadastrados aparecerão aqui.
                  </span>
                </div>
              )}

              {events.map((event, index) => {
                const slot = 3 - events.length + index; // 0 = fundo, 1 = meio, 2 = frente
                const rotation = [-24, -12, 0][slot];
                const cardTone =
                  slot === 2
                    ? "bg-zinc-200 text-zinc-900 border-white shadow-2xl"
                    : slot === 1
                      ? "bg-zinc-600 text-white border-white/25 shadow-xl"
                      : "bg-zinc-800 text-zinc-100 border-white/15 shadow-lg";

                const dj = event.dj_id ? djs.find((entry) => entry.id === event.dj_id) : null;
                const dateParts = getEventDateParts(event.event_date);
                const eventDetails = [event.event_time?.slice(0, 5), dj ? getDjName(dj) : null]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <div
                    key={event.id}
                    className={`dashboard-event-card absolute -bottom-6 -right-2 flex h-[335px] w-[225px] max-w-[88%] origin-bottom-right flex-col gap-3 rounded-[26px] border p-5 transition-transform ${cardTone}`}
                    style={{
                      transform: `rotate(${rotation}deg)`,
                      zIndex: index + 1,
                    }}
                  >
                    <span
                      className={`flex h-14 w-14 flex-col items-center justify-center rounded-2xl text-center ${
                        slot === 2 ? "bg-zinc-900/10 text-zinc-900" : "bg-white/15 text-white"
                      }`}
                    >
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wide ${
                          slot === 2 ? "text-zinc-600" : "text-zinc-300"
                        }`}
                      >
                        {dateParts.month}
                      </span>
                      <strong className="text-xl font-extrabold leading-none">
                        {dateParts.day}
                      </strong>
                    </span>

                    <strong className="line-clamp-2 text-base font-bold leading-snug">
                      {event.event_name}
                    </strong>

                    <span
                      className={`flex items-center gap-1 truncate text-xs ${
                        slot === 2 ? "text-zinc-700" : "text-zinc-300"
                      }`}
                    >
                      <MapPin
                        className={`h-3.5 w-3.5 shrink-0 ${
                          slot === 2 ? "text-rose-600" : "text-rose-300"
                        }`}
                      />
                      {event.location || "Local não informado"}
                    </span>

                    {eventDetails && (
                      <span
                        className={`text-[11px] font-medium ${
                          slot === 2 ? "text-zinc-600" : "text-zinc-400"
                        }`}
                      >
                        {eventDetails}
                      </span>
                    )}

                    {dj && (
                      <span className="mt-auto">
                        <ProfileAvatarButton
                          member={{
                            id: dj.id,
                            name: getDjName(dj),
                            avatarUrl: dj.avatar_url,
                          }}
                          onClick={onOpenDj}
                          darkBorder={slot === 2}
                        />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}