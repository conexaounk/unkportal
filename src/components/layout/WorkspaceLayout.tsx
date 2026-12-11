import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight, LogOut, Search, Settings } from "lucide-react";
import { toast } from "sonner";
import { navItems, workspaceItems } from "../../data/workspaceData";
import { useAuth } from "../../contexts/auth";
import { artistWorkerRequest } from "../../features/artists/lib/workerApi";

type SidebarProfile = {
  full_name: string;
  artist_name: string | null;
  avatar_url: string | null;
  is_admin: boolean | null;
  role: string | null;
};

const mobileNavItems = [
  ...navItems,
  ...workspaceItems,
  { label: "Configurações", icon: Settings, iconColor: "#a1a1aa" },
];

type WorkspaceLayoutProps = {
  activeNav: string;
  onNavigate: (page: string) => void;
  children: ReactNode;
};

export default function WorkspaceLayout({ activeNav, onNavigate, children }: WorkspaceLayoutProps) {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<SidebarProfile | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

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

  const allRailItems = [...navItems, ...workspaceItems];

  return (
    <div className="relative isolate min-h-screen w-full bg-[#070709] text-zinc-100">
      {/* Glow atmosférico neutro (sem roxo) */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-[32rem] w-[42rem] rounded-full bg-white/[0.03] blur-[140px]" />
        <div className="absolute bottom-0 right-10 h-[26rem] w-[30rem] rounded-full bg-zinc-400/[0.025] blur-[130px]" />
      </div>

      <div className="relative z-10 flex min-h-screen w-full pb-20 md:pb-0">
        {/* Rail lateral slim (referência) */}
        <aside className="sticky top-0 hidden h-screen w-[76px] shrink-0 flex-col items-center justify-between border-r border-white/[0.06] bg-[#0b0b0f]/95 py-4 backdrop-blur-xl md:flex">
          {/* Topo: logo UNK em pílula branca */}
          <div className="flex w-full flex-col items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate("Visão geral")}
              title="UNK Workspace"
              // Avatar do rodapé em tom grafite neutro (sem gradiente roxo)
            ></button>

            {/* Cápsula de ícones de navegação */}
            <div className="flex flex-col items-center gap-1.5 rounded-[22px] border border-white/[0.06] bg-white/[0.03] p-1.5">
              <nav className="flex flex-col items-center gap-1.5" aria-label="Navegação principal">
                {allRailItems.map(({ label, icon: Icon, iconColor }) => {
                  const isActive = activeNav === label;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => onNavigate(label)}
                      title={label}
                      aria-label={label}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl transition ${
                        isActive
                          ? "bg-zinc-100 text-zinc-950 shadow-md"
                          : "text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                      }`}
                    >
                      <Icon
                        size={18}
                        strokeWidth={isActive ? 2.1 : 1.75}
                        style={isActive ? { color: "#09090b" } : { color: iconColor }}
                      />
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Rodapé: Configurações, Sair e Avatar */}
          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate("Configurações")}
              title="Configurações"
              aria-label="Configurações"
              aria-current={activeNav === "Configurações" ? "page" : undefined}
              className={`flex h-10 w-10 items-center justify-center rounded-2xl transition ${
                activeNav === "Configurações"
                  ? "bg-white text-zinc-950 shadow-md"
                  : "text-zinc-400 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              <Settings size={18} strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={isSigningOut}
              title={isSigningOut ? "Saindo..." : "Sair"}
              aria-label={isSigningOut ? "Saindo..." : "Sair"}
              className="flex h-9 w-9 items-center justify-center rounded-2xl text-rose-400/80 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
            >
              <LogOut size={16} strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("Configurações")}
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
            </button>
          </div>
        </aside>

        {/* Área principal */}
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
                <button type="button" className="profile-button" aria-label="Perfil">
                  <ChevronRight size={15} />
                </button>
              </div>
            </header>
          )}
          {children}
        </main>
      </div>

      {/* Navegação móvel */}
      <nav
        className="mobile-nav fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#0b0b0f]/95 px-2 py-2 backdrop-blur-xl md:hidden"
        aria-label="Navegação móvel"
      >
        {mobileNavItems.map(({ label, icon: Icon, iconColor }) => {
          const isActive = activeNav === label;
          return (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-medium transition ${
                isActive ? "bg-white/10 text-white" : "text-zinc-400"
              }`}
            >
              <Icon style={{ color: isActive ? "#ffffff" : iconColor }} size={17} />
              <span>{label === "Configurações" ? "Config." : label.split(" ")[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
