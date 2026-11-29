import { useEffect, useState, type ReactNode } from 'react';
import {
  ChevronRight,
  MoreHorizontal,
  Search,
  Settings,
} from 'lucide-react';
import { navItems, workspaceItems } from '../../data/workspaceData';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../integrations/supabase/client';

type SidebarProfile = {
  full_name: string;
  artist_name: string | null;
  avatar_url: string | null;
  is_admin: boolean | null;
  role: string | null;
};

const mobileNavItems = [...navItems, ...workspaceItems, { label: 'Configurações', icon: Settings }];

type WorkspaceLayoutProps = {
  activeNav: string;
  onNavigate: (page: string) => void;
  children: ReactNode;
};

export default function WorkspaceLayout({ activeNav, onNavigate, children }: WorkspaceLayoutProps) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<SidebarProfile | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setProfile(null);
      return () => { active = false; };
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

    return () => { active = false; };
  }, [user]);

  const accountName = profile?.full_name || String(user?.user_metadata.full_name || "") || user?.email?.split("@")[0] || "Usuário";
  const accountInitials = accountName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const accountRole = profile?.is_admin ? "Admin UNK" : profile?.role === "dj" ? "DJ UNK" : profile?.role || "Artista";

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand-lockup"><div><strong>UNK</strong></div></div>
      <div className="sidebar-section"><span className="sidebar-label">Workspace</span><nav className="side-nav" aria-label="Navegação principal">{navItems.map(({ label, icon: Icon }) => <button className={`nav-item ${activeNav === label ? 'active' : ''}`} key={label} onClick={() => onNavigate(label)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span></button>)}</nav></div>
      <div className="sidebar-section workspace-links"><span className="sidebar-label">Gestão</span><nav className="side-nav">{workspaceItems.map(({ label, icon: Icon }) => <button className={`nav-item ${activeNav === label ? 'active' : ''}`} key={label} onClick={() => onNavigate(label)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span></button>)}</nav></div>
      <div className="sidebar-spacer" />
      <div className="sidebar-bottom">
        <button className={`nav-item ${activeNav === 'Configurações' ? 'active' : ''}`} onClick={() => onNavigate('Configurações')}><Settings size={18} /><span>Configurações</span></button>
        <div className="account-card"><div className="avatar avatar-admin">{profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : accountInitials}</div><div className="account-copy"><strong>{accountName}</strong><span>{accountRole}</span></div><MoreHorizontal size={17} className="muted-icon" /></div>
      </div>
    </aside>

    <main className="main-content">
      <header className="topbar">
        <div className="breadcrumb"><span>UNK</span><span className="slash">/</span><strong>{activeNav}</strong></div>
        <div className="top-actions"><div className="search-box"><Search size={17} /><input aria-label="Buscar" placeholder="Buscar no workspace" /></div><button className="profile-button"><ChevronRight size={15} /></button></div>
      </header>
      {children}
    </main>

    <nav className="mobile-nav" aria-label="Navegação móvel">{mobileNavItems.map(({ label, icon: Icon }) => <button key={label} className={activeNav === label ? 'active' : ''} onClick={() => onNavigate(label)} aria-label={label} aria-current={activeNav === label ? 'page' : undefined}><Icon size={18} /><span>{label === 'Configurações' ? 'Config.' : label.split(' ')[0]}</span></button>)}</nav>
  </div>;
}
