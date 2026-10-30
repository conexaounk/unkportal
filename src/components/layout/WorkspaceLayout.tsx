import { useState, type ReactNode } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ListMusic,
  MoreHorizontal,
  Pause,
  Play,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { navItems, workspaceItems, images } from '../../data/workspaceData';

type WorkspaceLayoutProps = {
  activeNav: string;
  isPlaying: boolean;
  onNavigate: (page: string) => void;
  onTogglePlaying: () => void;
  children: ReactNode;
};

export default function WorkspaceLayout({ activeNav, isPlaying, onNavigate, onTogglePlaying, children }: WorkspaceLayoutProps) {
  const [showNotification, setShowNotification] = useState(false);

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand-lockup"><div className="brand-mark">ʌ</div><div><strong>UNK</strong><span>gestão de direcionamento</span></div></div>
      <div className="sidebar-section"><span className="sidebar-label">Workspace</span><nav className="side-nav" aria-label="Navegação principal">{navItems.map(({ label, icon: Icon, badge }) => <button className={`nav-item ${activeNav === label ? 'active' : ''}`} key={label} onClick={() => onNavigate(label)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{badge && <em>{badge}</em>}</button>)}</nav></div>
      <div className="sidebar-section workspace-links"><span className="sidebar-label">Gestão</span><nav className="side-nav">{workspaceItems.map(({ label, icon: Icon }) => <button className={`nav-item ${activeNav === label ? 'active' : ''}`} key={label} onClick={() => onNavigate(label)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span></button>)}</nav></div>
      <div className="sidebar-spacer" />
      <div className="sidebar-bottom">
        <button className="nav-item" onClick={() => onNavigate('Ajuda')}><CircleHelp size={18} /><span>Central de ajuda</span></button>
        <button className="nav-item" onClick={() => onNavigate('Configurações')}><Settings size={18} /><span>Configurações</span></button>
        <div className="account-card"><div className="avatar avatar-admin">M</div><div className="account-copy"><strong>Marina Costa</strong><span>Admin UNK</span></div><MoreHorizontal size={17} className="muted-icon" /></div>
      </div>
    </aside>

    <main className="main-content">
      <header className="topbar">
        <div className="breadcrumb"><span>UNK</span><span className="slash">/</span><strong>{activeNav}</strong></div>
        <div className="top-actions"><div className="search-box"><Search size={17} /><input aria-label="Buscar" placeholder="Buscar no workspace" /></div><button className="icon-button notification-button" aria-label="Notificações" onClick={() => setShowNotification((visible) => !visible)}><Bell size={18} /><span /></button><button className="profile-button"><div className="avatar avatar-admin">M</div><span>Marina</span><ChevronRight size={15} /></button></div>
        {showNotification && <div className="notification-popover"><strong>Notificações</strong><p>Você tem 4 eventos próximos para revisar.</p><button onClick={() => setShowNotification(false)}>Fechar <X size={13} /></button></div>}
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