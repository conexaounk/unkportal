import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight, LogOut, MoreHorizontal, Search, Settings } from "lucide-react";
import { toast } from "sonner";
import { navItems, workspaceItems } from "../../data/workspaceData";
import { useAuth } from "../../contexts/auth";
import { supabase } from "../../integrations/supabase/client";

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

    void supabase
      .from("profiles")
      .select("full_name, artist_name, avatar_url, is_admin, role")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("Não foi possível carregar o perfil do usuário:", error);
          setProfile(null);
          return;
        }
        setProfile(data);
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
    <div className="workspace-frame relative isolate">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-[32rem] w-[42rem] rounded-full bg-white/[0.045] blur-[130px]" />
        <div className="absolute bottom-0 right-10 h-[26rem] w-[30rem] rounded-full bg-zinc-400/[0.035] blur-[120px]" />
      </div>
      <div
        className={`workspace-shell relative z-10 ${
          activeNav === "Visão geral" ? "workspace-shell-dashboard" : ""
        }`}
      >
        <aside className="workspace-sidebar sidebar">
          <div className="brand-lockup" title="UNK Workspace">
            <div>
              <strong>UNK</strong>
            </div>
          </div>
          <div className="sidebar-section">
            <span className="sidebar-label">Workspace</span>
            <nav className="side-nav" aria-label="Navegação principal">
              {navItems.map(({ label, icon: Icon, iconColor }) => (
                <button
                  className={`nav-item ${activeNav === label ? "active" : ""}`}
                  key={label}
                  onClick={() => onNavigate(label)}
                  title={label}
                  aria-label={label}
                  aria-current={activeNav === label ? "page" : undefined}
                >
                  <Icon style={{ color: iconColor }} size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>
          <div className="sidebar-section workspace-links">
            <span className="sidebar-label">Gestão</span>
            <nav className="side-nav" aria-label="Gestão do workspace">
              {workspaceItems.map(({ label, icon: Icon, iconColor }) => (
                <button
                  className={`nav-item ${activeNav === label ? "active" : ""}`}
                  key={label}
                  onClick={() => onNavigate(label)}
                  title={label}
                  aria-label={label}
                  aria-current={activeNav === label ? "page" : undefined}
                >
                  <Icon style={{ color: iconColor }} size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>
          <div className="sidebar-spacer" />
          <div className="sidebar-bottom">
            <button
              className={`nav-item ${activeNav === "Configurações" ? "active" : ""}`}
              onClick={() => onNavigate("Configurações")}
              title="Configurações"
              aria-label="Configurações"
              aria-current={activeNav === "Configurações" ? "page" : undefined}
            >
              <Settings style={{ color: "#a1a1aa" }} size={18} />
              <span>Configurações</span>
            </button>
            <button
              className="nav-item"
              onClick={() => void handleSignOut()}
              disabled={isSigningOut}
              title={isSigningOut ? "Saindo..." : "Sair"}
              aria-label={isSigningOut ? "Saindo..." : "Sair"}
            >
              <LogOut style={{ color: "#fb7185" }} size={18} />
              <span>{isSigningOut ? "Saindo..." : "Sair"}</span>
            </button>
            <div className="account-card" title={`${accountName} · ${accountRole}`}>
              <div className="avatar avatar-admin">
                {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : accountInitials}
              </div>
              <div className="account-copy">
                <strong>{accountName}</strong>
                <span>{accountRole}</span>
              </div>
              <MoreHorizontal size={17} className="muted-icon" />
            </div>
          </div>
        </aside>

        <main className="workspace-main main-content">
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
                <button className="profile-button">
                  <ChevronRight size={15} />
                </button>
              </div>
            </header>
          )}
          {children}
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Navegação móvel">
        {mobileNavItems.map(({ label, icon: Icon, iconColor }) => (
          <button
            key={label}
            className={activeNav === label ? "active" : ""}
            onClick={() => onNavigate(label)}
            aria-label={label}
            aria-current={activeNav === label ? "page" : undefined}
          >
            <Icon style={{ color: iconColor }} size={18} />
            <span>{label === "Configurações" ? "Config." : label.split(" ")[0]}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
