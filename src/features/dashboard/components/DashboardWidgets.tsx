import { useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Bell, CalendarDays, Clock3, Loader2, LogOut } from "lucide-react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { WorkspaceProfileContext } from "@/components/layout/WorkspaceProfileContext";
import {
  formatCurrency,
  getEventDateParts,
  getPaymentStatus,
  initials,
  type DashboardEvent,
  type DashboardMember,
  type DashboardPayment,
} from "../lib/model";

export function DashboardHeader({
  greeting,
  greetingName,
  welcomePhrase,
  welcomePhraseError,
  dateLabel,
  timeLabel,
  notifications,
  notificationsLoading,
  notificationsError,
  isSigningOut,
  onSignOut,
}: {
  greeting: string;
  greetingName: string;
  welcomePhrase: string | null;
  welcomePhraseError: string;
  dateLabel: string;
  timeLabel: string;
  notifications: import("../lib/model").DashboardNotification[];
  notificationsLoading: boolean;
  notificationsError: string;
  isSigningOut: boolean;
  onSignOut: () => void;
}) {
  const profile = useContext(WorkspaceProfileContext);

  return (
    <header className="relative flex flex-col gap-3 rounded-[28px] border border-white/[0.06] bg-[linear-gradient(150deg,#1d1d20,#0f0f11)] px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          to="/configuracoes"
          title={`${profile.name} · Perfil`}
          aria-label={`${profile.name} · Perfil`}
          className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-400 text-xs font-bold text-white shadow-md"
        >
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              className="h-full w-full object-cover"
            />
          ) : (
            profile.initials
          )}
        </Link>
        <div className="min-w-0">
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              {greeting}, {greetingName}
            </h1>
            {welcomePhrase ? (
              <span className="line-clamp-1 text-xs text-zinc-400">“{welcomePhrase}”</span>
            ) : (
              welcomePhraseError && (
                <span role="status" className="text-xs text-rose-300">
                  {welcomePhraseError}
                </span>
              )
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2.5">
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
                      <h3 className="text-sm font-medium text-zinc-100">{notification.title}</h3>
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
          onClick={onSignOut}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-200 text-zinc-950 shadow-sm transition hover:bg-rose-100 disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}

export function ProfileAvatar({
  member,
  size = "md",
}: {
  member: DashboardMember;
  size?: "sm" | "md";
}) {
  const dimensions = size === "sm" ? "h-8 w-8 text-[10px]" : "h-10 w-10 text-xs";
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-zinc-950 bg-zinc-800 font-bold text-white shadow-md transition hover:z-20 hover:scale-110 ${dimensions}`}
    >
      {member.avatarUrl ? (
        <img src={member.avatarUrl} alt={member.name} className="h-full w-full object-cover" />
      ) : (
        initials(member.name)
      )}
    </span>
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
        className="absolute bottom-0 right-0 z-10 my-0 pl-2 pt-2"
        style={{ width: notchWidth, height: notch.height }}
      >
        {notchContent}
      </div>
    </div>
  );
}

export function TopSummaryCard({
  gradientId,
  icon,
  badgeText,
  title,
  subtitle,
  actionLabel,
  actionTo,
  onAction,
  members,
  memberTo,
  paymentItems,
  showAllPayments,
  contentClassName = "p-5",
}: {
  gradientId: string;
  icon: ReactNode;
  badgeText: string;
  title?: string;
  subtitle?: string;
  actionLabel: string;
  actionTo?: LinkProps["to"];
  onAction?: () => void;
  members?: DashboardMember[];
  memberTo?: (id: string) => ReactNode;
  paymentItems?: DashboardPayment[];
  showAllPayments?: boolean;
  contentClassName?: string;
}) {
  return (
    <NotchCard
      gradientId={gradientId}
      notch={{ width: 118, height: 44 }}
      className="h-[205px] transition-transform duration-200 hover:-translate-y-0.5 lg:h-[220px]"
      notchContent={
        actionTo ? (
          <Link
            to={actionTo}
            className="flex h-full w-full items-center justify-center gap-1 rounded-full bg-zinc-100 px-3 text-[11px] font-bold text-zinc-950 shadow-md transition hover:bg-white"
          >
            <span>{actionLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={onAction}
            className="flex h-full w-full items-center justify-center gap-1 rounded-full bg-zinc-100 px-3 text-[11px] font-bold text-zinc-950 shadow-md transition hover:bg-white"
          >
            <span>{actionLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )
      }
    >
      <div className={`relative flex h-full flex-col justify-between ${contentClassName}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="unk-liquid-tile flex h-9 w-9 items-center justify-center rounded-xl text-zinc-100">
            {icon}
          </span>
          <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-200">
            {badgeText}
          </span>
        </div>
        {members && memberTo ? (
          <div className="my-1 flex items-center gap-1.5 overflow-x-auto py-0.5">
            {members.length > 0 ? (
              <div className="flex items-center -space-x-2">
                {members.slice(0, 7).map((member) => memberTo(member.id))}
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
        {members && (
          <div className="max-w-[65%]">
            <h2 className="truncate text-base font-bold tracking-tight text-white">{title}</h2>
            <p className="mt-0.5 truncate text-[11px] text-zinc-400">{subtitle}</p>
          </div>
        )}
      </div>
    </NotchCard>
  );
}

export function AgendaFeaturedCompositeCard({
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
  const leftBoxHeight = Math.min(190, Math.max(170, height * 0.42));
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
          className="pointer-events-none absolute inset-0 -mx-px px-px backdrop-blur-[28px] backdrop-saturate-[140%]"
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
      <div
        className="relative z-10 -my-[19px] flex h-full flex-col justify-between p-5 sm:p-6"
        style={
          isDesktop
            ? { paddingTop: 33, paddingBottom: leftBoxHeight - 3, paddingRight: 123 }
            : undefined
        }
      >
        {mainContent}
      </div>
      <div
        className={`relative z-10 -my-[162px] flex flex-col justify-between rounded-[24px] border border-white/40 bg-[rgba(29,27,31,0.22)] px-4 py-3 text-zinc-950 shadow-2xl backdrop-blur-xl ${
          isDesktop ? "absolute bottom-0 left-0" : "mx-3"
        }`}
        style={isDesktop ? { width: leftBoxWidth - 10, height: leftBoxHeight - 10 } : undefined}
      >
        {aiChatContent}
      </div>
      <div
        className={`z-10 ${
          isDesktop
            ? "absolute bottom-0 right-0 mt-[18px] mb-[18px] pl-2 pt-9 pb-[17px]"
            : "mx-3 mb-3"
        }`}
        style={isDesktop ? { width: rightPillWidth, height: rightPillHeight } : undefined}
      >
        <div className="flex h-full w-full flex-row items-center justify-around rounded-full border border-white/40 bg-zinc-100/95 py-2 text-zinc-900 shadow-2xl backdrop-blur-xl sm:flex-col">
          {rightVerticalPill}
        </div>
      </div>
    </div>
  );
}
