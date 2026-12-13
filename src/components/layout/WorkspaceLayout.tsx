import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { LogOut, Search } from "lucide-react";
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

const mobileNavItems = [...navItems.slice(1), navItems[0]!, ...workspaceItems, settingsItem];
type WorkspaceItem = (typeof navItems)[number];

function DockRouteLink({
  item,
  pathname,
  mouseX,
  onActivate,
}: {
  item: WorkspaceItem;
  pathname: string;
  mouseX: MotionValue<number>;
  onActivate: (isActive: boolean) => void;
}) {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const distance = useTransform(mouseX, (value) => {
    const bounds = linkRef.current?.getBoundingClientRect();
    return bounds ? value - bounds.left - bounds.width / 2 : 100;
  });
  const scale = useSpring(useTransform(distance, [-100, 0, 100], [1, 1.42, 1]), {
    mass: 0.1,
    stiffness: 180,
    damping: 14,
  });
  const Icon = item.icon;
  const isActive = pathname === item.to || pathname.startsWith(`${String(item.to)}/`);

  return (
    <Link
      ref={linkRef}
      to={item.to}
      title={item.label}
      aria-label={item.label}
      aria-current={isActive ? "page" : undefined}
      onClick={(event) => {
        if (isActive) event.preventDefault();
        onActivate(isActive);
      }}
      className={`group relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-colors ${
        isActive ? "bg-white/15" : "hover:bg-white/10"
      }`}
    >
      <motion.span style={{ scale }} className="flex items-center justify-center">
        <Icon size={21} style={{ color: isActive ? "#fff" : item.iconColor }} />
      </motion.span>
      {isActive && <span className="absolute -bottom-1 h-1 w-1 rounded-full bg-white/80" />}
      <span className="pointer-events-none absolute -top-9 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/10 bg-zinc-900 px-2 py-1 text-[10px] text-white opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        {item.label}
      </span>
    </Link>
  );
}

type WorkspaceLayoutProps = {
  children: ReactNode;
};

export default function WorkspaceLayout({ children }: WorkspaceLayoutProps) {
  const { user, signOut } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const allRailItems = [...navItems, ...workspaceItems];
  const dockItems = [...navItems.slice(1), navItems[0]!, ...workspaceItems, settingsItem];
  const activeNav =
    [...allRailItems, settingsItem].find(
      (item) => pathname === item.to || pathname.startsWith(`${String(item.to)}/`),
    )?.label ?? "Visão geral";
  const [profile, setProfile] = useState<SidebarProfile | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [minimizedPath, setMinimizedPath] = useState<string | null>(null);
  const dockMouseX = useMotionValue(Number.NEGATIVE_INFINITY);
  const isMinimized = minimizedPath === pathname;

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
      {/* Glow atmosférico neutro (sem roxo) */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-[32rem] w-[42rem] rounded-full bg-white/[0.03] blur-[140px]" />
        <div className="absolute bottom-0 right-10 h-[26rem] w-[30rem] rounded-full bg-zinc-400/[0.025] blur-[130px]" />
      </div>

      <div className="relative z-10 flex min-h-screen w-full pb-24">
        <main className="main-content min-w-0 flex-1">
          {activeNav !== "Visão geral" && (
            <header className="topbar">
              <div className="breadcrumb">
                <span>UNK</span>
                <span className="slash">/</span>
                <strong>{activeNav}</strong>
              </div>
              <div className="top-actions">
                <div className="search-box">
                  <Search size={17} />
                  <input aria-label="Buscar" placeholder="Buscar no workspace" />
                </div>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={isSigningOut}
                  title={isSigningOut ? "Saindo..." : "Sair"}
                  aria-label={isSigningOut ? "Saindo..." : "Sair"}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-rose-300 transition hover:bg-rose-500/15 disabled:opacity-50"
                >
                  <LogOut size={16} />
                </button>
                <Link
                  to={settingsItem.to}
                  title={`${accountName} · ${accountRole}`}
                  aria-label={`${accountName} · ${accountRole}`}
                  className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-400 text-xs font-bold text-white shadow-md transition hover:scale-105"
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={accountName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    accountInitials
                  )}
                </Link>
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

      <nav
        className="fixed bottom-8 left-1/2 z-40 hidden max-w-[calc(100vw-2rem)] -translate-x-1/2 items-end gap-1 overflow-visible rounded-[24px] border border-white/15 bg-zinc-900/75 px-[21px] py-2.5 shadow-[0_12px_48px_rgba(0,0,0,0.55)] backdrop-blur-2xl md:flex"
        aria-label="Navegação principal"
        onMouseMove={(event) => dockMouseX.set(event.clientX)}
        onMouseLeave={() => dockMouseX.set(Number.NEGATIVE_INFINITY)}
      >
        {dockItems.map((item) => (
          <DockRouteLink
            key={item.label}
            item={item}
            pathname={pathname}
            mouseX={dockMouseX}
            onActivate={(isActive) => {
              if (isActive) {
                setMinimizedPath(isMinimized ? null : pathname);
              } else {
                setMinimizedPath(null);
              }
            }}
          />
        ))}
      </nav>

      {/* Navegação móvel */}
      <nav
        className="mobile-nav fixed bottom-4 left-1/2 z-40 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 items-end gap-0 overflow-visible rounded-[24px] border border-white/15 bg-zinc-900/75 px-2 py-2.5 shadow-[0_12px_48px_rgba(0,0,0,0.55)] backdrop-blur-2xl md:hidden"
        aria-label="Navegação móvel"
      >
        {mobileNavItems.map(({ label, to, icon: Icon, iconColor }) => (
          <Link
            key={label}
            to={to}
            title={label}
            aria-label={label}
            className="group relative flex h-12 w-8 shrink-0 items-center justify-center rounded-2xl text-zinc-400 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            activeProps={{ "aria-current": "page", className: "bg-white/15" }}
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`transition-transform duration-200 group-hover:-translate-y-1 group-hover:scale-125 group-active:-translate-y-1 group-active:scale-125 ${isActive ? "-translate-y-1 scale-110" : ""}`}
                  style={{ color: isActive ? "#ffffff" : iconColor }}
                  size={18}
                />
                {isActive && (
                  <span className="absolute -bottom-1 h-1 w-1 rounded-full bg-white/80" />
                )}
                <span className="pointer-events-none absolute -top-9 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/10 bg-zinc-900 px-2 py-1 text-[10px] text-white opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {label}
                </span>
              </>
            )}
          </Link>
        ))}
      </nav>
    </div>
  );
}
