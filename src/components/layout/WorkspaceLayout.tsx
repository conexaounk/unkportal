import { useEffect, useState, type ReactNode } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ListMusic,
  MoreHorizontal,
  Pause,
  Play,
  Search,
  Settings,
} from 'lucide-react';
import { navItems, workspaceItems, images } from '../../data/workspaceData';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../integrations/supabase/client';

type SidebarProfile = {
  full_name: string;
  artist_name: string | null;
  avatar_url: string | null;
  is_admin: boolean | null;
  role: string | null;
};

type WorkspaceLayoutProps = {
  activeNav: string;
  isPlaying: boolean;
  onNavigate: (page: string) => void;
  onTogglePlaying: () => void;
  children: ReactNode;
};

export default function WorkspaceLayout({ activeNav, isPlaying, onNavigate, onTogglePlaying, children }: WorkspaceLayoutProps) {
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
        <button className="nav-item" onClick={() => onNavigate('Ajuda')}><CircleHelp size={18} /><span>Central de ajuda</span></button>
        <button className="nav-item" onClick={() => onNavigate('Configurações')}><Settings size={18} /><span>Configurações</span></button>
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

    <footer className="now-playing">
      <div className="playing-track"><div className="vinyl-mini"><div /></div><div><strong>UNK — Frequência da semana</strong><span>seleção editorial · novembro</span></div></div>
      <div className="player-controls"><button aria-label="Faixa anterior"><ChevronLeft size={19} /></button><button className="play-control" onClick={onTogglePlaying} aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}>{isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button><button aria-label="Próxima faixa"><ChevronRight size={19} /></button></div>
      <div className="player-progress"><span>01:24</span><div><span style={{ width: isPlaying ? '58%' : '27%' }} /></div><span>03:42</span></div>
      <div className="player-context"><ListMusic size={17} /><span>Contexto atual</span><div className="avatar avatar-tiny" style={{ backgroundImage: `url(${images.artist})` }} /></div>
    </footer>
    <nav className="mobile-nav" aria-label="Navegação móvel">{navItems.slice(0, 4).map(({ label, icon: Icon }) => <button key={label} className={activeNav === label ? 'active' : ''} onClick={() => onNavigate(label)}><Icon size={18} /><span>{label.split(' ')[0]}</span></button>)}</nav>
  </div>;
}
