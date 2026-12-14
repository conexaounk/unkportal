import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { LogOut, Settings, UserRound } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { navItems, settingsItem, workspaceItems } from "../../data/workspaceData";
import { useAuth } from "@/features/auth/auth";
import { artistWorkerRequest } from "../../features/artists/lib/workerApi";
import { WorkspaceProfileContext } from "./WorkspaceProfileContext";

type SidebarProfile = {
  full_name: string;
  artist_name: string | null;
  avatar_url: string | null;
  is_admin: boolean | null;
  role: string | null;
};

const mobileNavItems = [...navItems.slice(1), navItems[0]!, ...workspaceItems];
type WorkspaceItem = (typeof navItems)[number];
type GenieTransition = { path: string; id: number };

function createGeniePath(button: HTMLAnchorElement) {
  const origin = button.getBoundingClientRect();
  const target = document.querySelector<HTMLElement>(".main-content")?.getBoundingClientRect();
  const x = origin.left + origin.width / 2;
  const y = origin.top + origin.height / 2;
  const targetY = Math.max(24, y - 60);
  const targetWidth = target
    ? Math.min(target.width * 0.72, 110)
    : Math.min(window.innerWidth * 0.72, 110);
  const originHalfWidth = Math.max(origin.width / 2, 16);
  const targetHalfWidth = targetWidth / 2;
  const left = Math.max(12, Math.min(window.innerWidth - 12, x - targetHalfWidth));
  const right = Math.max(12, Math.min(window.innerWidth - 12, x + targetHalfWidth));
  const controlY = targetY + (y - targetY) * 0.55;

  return [
    `M ${x - originHalfWidth} ${y}`,
    `C ${x - originHalfWidth} ${controlY}, ${left} ${controlY}, ${left} ${targetY}`,
    `L ${right} ${targetY}`,
    `C ${right} ${controlY}, ${x + originHalfWidth} ${controlY}, ${x + originHalfWidth} ${y}`,
    "Z",
  ].join(" ");
}

function DockRouteLink({
  item,
  pathname,
  mouseX,
  onSelect,
  reduceMotion,
  compact = false,
}: {
  item: WorkspaceItem;
  pathname: string;
  mouseX: MotionValue<number>;
  onSelect: (button: HTMLAnchorElement, isActive: boolean) => void;
  reduceMotion: boolean;
  compact?: boolean;
}) {
  const slotRef = useRef<HTMLDivElement>(null);
  const distance = useTransform(mouseX, (value) => {
    const bounds = slotRef.current?.getBoundingClientRect();
    return bounds ? value - bounds.left - bounds.width / 2 : Number.POSITIVE_INFINITY;
  });
  const spring = { mass: 0.12, stiffness: 210, damping: 16 };
  const scale = useSpring(
    useTransform(distance, [-112, -56, 0, 56, 112], [1, 1.1, 1.52, 1.1, 1]),
    spring,
  );
  const lift = useSpring(
    useTransform(distance, [-112, -56, 0, 56, 112], [0, -3, -9, -3, 0]),
    spring,
  );
  const zIndex = useTransform(scale, (value) => Math.round(value * 10));
  const Icon = item.icon;
  const isActive = pathname === item.to || pathname.startsWith(`${String(item.to)}/`);

  return (
    <motion.div
      ref={slotRef}
      className={`group relative flex shrink-0 items-center justify-center ${compact ? "h-10 w-10" : "h-12 w-12"}`}
      style={{ zIndex: reduceMotion ? 1 : zIndex }}
    >
      <motion.div
        className="h-full w-full"
        style={{
          scale: reduceMotion ? 1 : scale,
          y: reduceMotion ? 0 : lift,
          transformOrigin: "center bottom",
        }}
      >
        <Link
          to={item.to}
          title={item.label}
          aria-label={item.label}
          aria-current={isActive ? "page" : undefined}
          onClick={(event) => {
            if (isActive) event.preventDefault();
            onSelect(event.currentTarget, isActive);
          }}
          style={{ backgroundColor: isActive ? item.iconColor : "rgba(255, 255, 255, 0.07)" }}
          className={`relative flex h-full w-full items-center justify-center rounded-[16px] border shadow-[inset_0_1px_2px_rgba(255,255,255,0.15),0_7px_14px_rgba(0,0,0,0.22)] transition-[filter,box-shadow] duration-200 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400 ${
            isActive ? "border-white/50" : "border-white/15"
          }`}
        >
          <Icon size={compact ? 18 : 21} className="text-white drop-shadow-sm" />
          {isActive && <span className="absolute -bottom-1.5 h-1 w-1 rounded-full bg-zinc-900" />}
        </Link>
      </motion.div>
      <span className="pointer-events-none absolute -top-9 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/10 bg-zinc-900 px-2 py-1 text-[10px] text-white opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        {item.label}
      </span>
    </motion.div>
  );
}

type WorkspaceLayoutProps = {
  children: ReactNode;
};

export default function WorkspaceLayout({ children }: WorkspaceLayoutProps) {
  const { user, signOut } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const allRailItems = [...navItems, ...workspaceItems];
  const dockItems = [...navItems.slice(1), navItems[0]!, ...workspaceItems];
  const activeNav =
    [...allRailItems, settingsItem].find(
      (item) => pathname === item.to || pathname.startsWith(`${String(item.to)}/`),
    )?.label ?? "Visão geral";
  const [profile, setProfile] = useState<SidebarProfile | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [minimizedPath, setMinimizedPath] = useState<string | null>(null);
  const dockMouseX = useMotionValue(Number.POSITIVE_INFINITY);
  const reduceMotion = Boolean(useReducedMotion());
  const gradientId = useId().replaceAll(":", "");
  const [genieTransition, setGenieTransition] = useState<GenieTransition | null>(null);
  const transitionTimer = useRef<number | null>(null);
  const transitionId = useRef(0);
  const isMinimized = minimizedPath === pathname;

  useEffect(
    () => () => {
      if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
    },
    [],
  );

  function selectDockItem(button: HTMLAnchorElement, isActive: boolean) {
    if (
      !reduceMotion &&
      !isActive &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
      transitionId.current += 1;
      setGenieTransition({ path: createGeniePath(button), id: transitionId.current });
      transitionTimer.current = window.setTimeout(() => setGenieTransition(null), 190);
    }

    if (isActive) {
      setMinimizedPath(isMinimized ? null : pathname);
    } else {
      setMinimizedPath(null);
    }
  }

  useEffect(() => {
    let active = true;
    if (!user) {
      setProfile(null);
      return () => {
        active = false;
      };
    }

    void artistWorkerRequest<{ data: SidebarProfile }>("/api/perfis/me")
      .then(({ data }) => {
        if (active) setProfile(data);
      })
      .catch((error) => {
        if (active) {
          console.error("Não foi possível carregar o perfil do usuário:", error);
          setProfile(null);
        }
      });

    return () => {
      active = false;
    };
  }, [user]);

  const accountName =
    profile?.full_name ||
    String(user?.user_metadata.full_name || "") ||
    user?.email?.split("@")[0] ||
    "Usuário";
  const accountInitials = accountName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const accountRole = profile?.is_admin
    ? "Admin UNK"
    : profile?.role === "dj"
      ? "DJ UNK"
      : profile?.role || "Artista";

  const handleSignOut = async () => {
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
  };

  return (
    <div className="relative isolate min-h-screen w-full bg-[#070709] text-zinc-100">
      <div className="relative z-10 my-[6px] flex min-h-screen w-full pb-0">
        <main className="main-content min-w-0 flex-1">
          {activeNav !== "Visão geral" && (
            <header className="topbar">
              <div className="breadcrumb">
                <span>UNK</span>
                <span className="slash">/</span>
                <strong>{activeNav}</strong>
              </div>
            </header>
          )}
          <AnimatePresence mode="wait" initial={false}>
            {!isMinimized && (
              <motion.div
                key={pathname}
                initial={{ opacity: 0, scaleX: 0.18, scaleY: 0.06, y: 90 }}
                animate={{ opacity: 1, scaleX: 1, scaleY: 1, y: 0 }}
                exit={{ opacity: 0, scaleX: 0.18, scaleY: 0.06, y: 90 }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: "center bottom" }}
              >
                <WorkspaceProfileContext.Provider
                  value={{
                    name: accountName,
                    initials: accountInitials,
                    avatarUrl: profile?.avatar_url ?? null,
                  }}
                >
                  {children}
                </WorkspaceProfileContext.Provider>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      <div className="fixed bottom-24 right-3 z-40 sm:right-6 xl:bottom-8">
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Conta de ${accountName}`}
              className="flex h-12 items-center gap-2 border border-white/20 bg-[#17181a] py-1 pl-1 pr-4 text-sm font-semibold text-white shadow-xl transition hover:bg-zinc-800 [clip-path:polygon(0_0,90%_0,100%_30%,100%_100%,10%_100%,0_70%)]"
            >
              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-400 text-xs font-bold">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  accountInitials
                )}
              </span>
              <span className="hidden max-w-28 truncate sm:block">{accountName}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="end"
            className="w-60 rounded-2xl border-white/10 bg-[#1d1d20] p-2 text-zinc-100 shadow-2xl"
          >
            <div className="border-b border-white/10 px-3 py-2">
              <p className="truncate text-sm font-semibold">{accountName}</p>
              <p className="text-xs text-zinc-400">{accountRole}</p>
            </div>
            <Link
              to={settingsItem.to}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-white/10"
            >
              <UserRound size={16} /> Meu perfil
            </Link>
            <Link
              to={settingsItem.to}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-white/10"
            >
              <Settings size={16} /> Configurações
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={isSigningOut}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-rose-300 hover:bg-white/10 disabled:opacity-50"
            >
              <LogOut size={16} /> {isSigningOut ? "Saindo..." : "Sair"}
            </button>
          </PopoverContent>
        </Popover>
      </div>

      {genieTransition && (
        <motion.svg
          key={genieTransition.id}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 size-full print:hidden"
          viewBox={`0 0 ${window.innerWidth} ${window.innerHeight}`}
          preserveAspectRatio="none"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.25, 0] }}
          transition={{ duration: 0.19, ease: "easeOut" }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--app-info-solid)" stopOpacity="0" />
              <stop offset="100%" stopColor="var(--app-info-solid)" stopOpacity="0.34" />
            </linearGradient>
          </defs>
          <motion.path
            d={genieTransition.path}
            fill={`url(#${gradientId})`}
            stroke="var(--app-info-solid)"
            strokeOpacity="0.3"
            strokeWidth="1.5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          />
        </motion.svg>
      )}
      <nav
        className="fixed bottom-8 left-1/2 z-40 hidden max-w-[calc(100vw-2rem)] -translate-x-1/2 items-end gap-3 overflow-visible border border-white/15 bg-[#17181a]/95 px-4 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.42)] backdrop-blur-2xl [clip-path:polygon(0_0,97%_0,100%_28%,100%_100%,3%_100%,0_72%)] md:flex"
        aria-label="Navegação principal"
        onPointerMove={(event) => {
          if (event.pointerType === "mouse") dockMouseX.set(event.clientX);
        }}
        onPointerLeave={() => dockMouseX.set(Number.POSITIVE_INFINITY)}
      >
        {dockItems.map((item) => (
          <DockRouteLink
            key={item.label}
            item={item}
            pathname={pathname}
            mouseX={dockMouseX}
            onSelect={selectDockItem}
            reduceMotion={reduceMotion}
          />
        ))}
      </nav>

      {/* Navegação móvel */}
      <nav
        className="mobile-nav fixed bottom-4 left-1/2 z-40 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 items-end gap-0.5 overflow-x-auto overflow-y-hidden border border-white/15 bg-[#17181a]/95 px-3 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.42)] backdrop-blur-2xl [clip-path:polygon(0_0,97%_0,100%_28%,100%_100%,3%_100%,0_72%)] md:hidden"
        aria-label="Navegação móvel"
        onPointerMove={(event) => {
          if (event.pointerType === "mouse") dockMouseX.set(event.clientX);
        }}
        onPointerLeave={() => dockMouseX.set(Number.POSITIVE_INFINITY)}
      >
        {mobileNavItems.map((item) => (
          <DockRouteLink
            key={item.label}
            item={item}
            pathname={pathname}
            mouseX={dockMouseX}
            onSelect={(button, isActive) => {
              if (!isActive) selectDockItem(button, isActive);
            }}
            reduceMotion={reduceMotion}
            compact
          />
        ))}
      </nav>
    </div>
  );
}
