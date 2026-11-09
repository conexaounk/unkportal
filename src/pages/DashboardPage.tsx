import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../integrations/supabase/client";
import type { Tables } from "../integrations/supabase/types";
import { images } from "../data/workspaceData";

type DashboardDj = Pick<Tables<"djs">, "id" | "artist_name" | "full_name" | "genre" | "avatar_url">;
type DashboardProject = Pick<Tables<"user_projects">, "id" | "title" | "theme" | "progress" | "status">;
type DashboardEvent = Pick<
  Tables<"admin_events">,
  "id" | "event_name" | "event_date" | "location" | "dj_id" | "status"
>;

type DashboardPageProps = {
  isPlaying: boolean;
  onTogglePlaying: () => void;
  onNavigate: (page: string) => void;
};

const categories = ["Tudo", "DJs", "Artistas", "Projetos", "Eventos"];
const projectCovers = ["cover-one", "cover-two", "cover-three", "cover-four"];
const artistColors = ["teal", "peach", "coral", "sand"];
const eventTones = ["event-teal", "event-coral", "event-peach"];

function displayDjName(dj: DashboardDj) {
  return dj.artist_name || dj.full_name;
}

function displayProjectStatus(status: string) {
  const normalized = status.toLowerCase();
  if (["completed", "complete", "concluído", "concluido"].includes(normalized)) return "Concluído";
  if (["pending", "waiting", "aguardando"].includes(normalized)) return "Aguardando";
  return status || "Em andamento";
}

export default function DashboardPage({ isPlaying, onTogglePlaying, onNavigate }: DashboardPageProps) {
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState("Tudo");
  const [selectedDjId, setSelectedDjId] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState(0);
  const [djs, setDjs] = useState<DashboardDj[]>([]);
  const [projects, setProjects] = useState<DashboardProject[]>([]);
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      if (!user) {
        setIsLoading(false);
        setLoadError("Não foi possível identificar a sessão atual.");
        return;
      }

      const today = new Date().toISOString().slice(0, 10);
      const [djResult, projectResult, eventResult] = await Promise.all([
        supabase.from("djs").select("id, artist_name, full_name, genre, avatar_url").order("artist_name"),
        supabase.from("user_projects").select("id, title, theme, progress, status").eq("user_id", user.id).order("updated_at", { ascending: false }),
        supabase.from("admin_events").select("id, event_name, event_date, location, dj_id, status").eq("user_id", user.id).gte("event_date", today).order("event_date").limit(3),
      ]);

      if (!active) return;
      const failedResult = [djResult, projectResult, eventResult].find((result) => result.error);
      if (failedResult?.error) {
        console.error("Não foi possível carregar os dados do dashboard:", failedResult.error);
        setLoadError("Não foi possível carregar os dados do workspace. Tente novamente.");
        setIsLoading(false);
        return;
      }

      const eventRows = eventResult.data ?? [];
      let eventDjs: Array<{ event_id: string; dj_id: string }> = [];
      if (eventRows.length) {
        const { data, error } = await supabase
          .from("event_djs")
          .select("event_id, dj_id")
          .in("event_id", eventRows.map((event) => event.id));
        if (error) {
          console.error("Não foi possível carregar os DJs associados aos eventos:", error);
          setLoadError("Não foi possível carregar os dados do workspace. Tente novamente.");
          setIsLoading(false);
          return;
        }
        eventDjs = data ?? [];
      }
      if (!active) return;

      const djByEventId = new Map(eventDjs.map((association) => [association.event_id, association.dj_id]));
      setDjs(djResult.data ?? []);
      setProjects(projectResult.data ?? []);
      setEvents(eventRows.map((event) => ({
        ...event,
        dj_id: event.dj_id || djByEventId.get(event.id) || null,
      })));
      setIsLoading(false);
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [user]);

  const selectedEventIndex = events.length ? Math.min(selectedEvent, events.length - 1) : 0;
  const selectedEventData = events[selectedEventIndex];
  const djById = new Map(djs.map((dj) => [dj.id, dj]));
  const todayLabel = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date()).toUpperCase();
  const greetingName = user?.user_metadata.full_name || user?.email?.split("@")[0] || "bem-vindo";
  const localHour = new Date().getHours();
  const greeting = localHour >= 5 && localHour < 12 ? "Bom dia" : localHour < 18 && localHour >= 12 ? "Boa tarde" : "Boa noite";

  if (isLoading) {
    return <div className="page-content"><p role="status">Carregando dados do workspace...</p></div>;
  }

  if (loadError) {
    return <div className="page-content"><div className="empty-management" role="alert">{loadError}</div></div>;
  }

  return <div className="page-content">
    <section className="welcome-row">
      <div>
        <p className="eyebrow">{todayLabel}</p>
        <h1>{greeting}, {greetingName} <span>✦</span></h1>
        <p className="page-subtitle">Sua cena está em movimento. Aqui está o que pede sua atenção.</p>
      </div>
      <button className="primary-button" onClick={() => onNavigate("Projetos")}><Plus size={17} /> Novo projeto</button>
    </section>

    <section className="hero-grid">
      <div className="hero-card">
        <img src={images.hero} alt="DJ em apresentação com luzes vermelhas" />
        <div className="hero-overlay" />
        <div className="hero-content">
          <span className="hero-kicker"><span className="live-dot" /> EM DESTAQUE · WORKSPACE</span>
          <h2>Uma nova frequência<br /><i>para cada projeto.</i></h2>
          <p>Direção, estratégia e sensibilidade para transformar presença em cultura.</p>
          <button className="light-button" onClick={onTogglePlaying}>{isPlaying ? <Pause size={16} /> : <Play size={16} fill="currentColor" />} {isPlaying ? "Pausar destaque" : "Ouvir manifesto"}</button>
        </div>
        <div className="hero-progress"><span style={{ width: isPlaying ? "62%" : "34%" }} /></div>
      </div>
      <div className="focus-card">
        <div className="section-heading compact"><span>Próximo evento</span><button className="more-button" aria-label="Mais opções"><MoreHorizontal size={18} /></button></div>
        {selectedEventData ? <>
          <div className="focus-art"><img src={djById.get(selectedEventData.dj_id ?? "")?.avatar_url || images.artist} alt={selectedEventData.event_name} /><span className="focus-status">{selectedEventData.status || "AGENDADO"}</span></div>
          <p className="focus-type">EVENTO · {new Date(`${selectedEventData.event_date}T12:00:00`).toLocaleDateString("pt-BR")}</p>
          <h3>{selectedEventData.event_name}</h3>
          <p className="focus-copy">{selectedEventData.location || "Local a confirmar"}{selectedEventData.dj_id ? ` · ${djById.get(selectedEventData.dj_id) ? displayDjName(djById.get(selectedEventData.dj_id)!) : "DJ"}` : ""}</p>
          <div className="focus-footer"><span>Próximo da agenda</span><ArrowRight size={16} /></div>
        </> : <div className="empty-management"><CalendarDays size={22} /><strong>Nenhum evento próximo</strong><span>Os próximos eventos cadastrados aparecerão aqui.</span></div>}
      </div>
    </section>

    <section className="section-block">
      <div className="section-heading"><div><p className="eyebrow">SEU ROSTER</p><h2>DJs em movimento</h2></div><button className="text-button" onClick={() => onNavigate("DJs")}>Ver todos <ArrowRight size={15} /></button></div>
      <div className="artist-row">
        {djs.slice(0, 4).map((dj, index) => <button className={`artist-card ${selectedDjId === dj.id ? "selected" : ""}`} key={dj.id} onClick={() => setSelectedDjId(dj.id)}><div className={`artist-image ${artistColors[index % artistColors.length]}`}><img src={dj.avatar_url || images.djFour} alt={displayDjName(dj)} /></div><strong>{displayDjName(dj)}</strong><span>{dj.genre || "Artista"}</span></button>)}
        <button className="artist-card add-artist" onClick={() => onNavigate("DJs")}><div className="add-circle"><Plus size={22} /></div><strong>Adicionar</strong><span>novo DJ</span></button>
      </div>
    </section>

    <section className="lower-grid">
      <div className="section-block projects-block">
        <div className="section-heading"><div><p className="eyebrow">ACOMPANHE DE PERTO</p><h2>Projetos ativos</h2></div><button className="text-button" onClick={() => onNavigate("Projetos")}>Ver todos <ArrowRight size={15} /></button></div>
        <div className="category-chips">{categories.map((category) => <button key={category} className={activeCategory === category ? "active" : ""} onClick={() => setActiveCategory(category)}>{category}</button>)}</div>
        <div className="project-list">
          {projects.slice(0, 3).map((project, index) => {
            const progress = project.progress ?? 0;
            return <div className="project-row" key={project.id}><div className={`project-cover ${projectCovers[index % projectCovers.length]}`}><span>{project.title.slice(0, 2).toUpperCase()}</span></div><div className="project-info"><strong>{project.title}</strong><span>{project.theme || "Projeto"} · {displayProjectStatus(project.status)}</span></div><div className="project-progress"><div><span style={{ width: `${progress}%` }} /></div><small>{progress}%</small></div><span className={`status-pill ${progress >= 100 ? "teal-pill" : "peach-pill"}`}>{displayProjectStatus(project.status)}</span><button className="row-more" aria-label={`Mais opções para ${project.title}`}><MoreHorizontal size={18} /></button></div>;
          })}
          {projects.length === 0 && <div className="empty-management"><strong>Nenhum projeto cadastrado</strong><span>Crie um projeto para acompanhar seu progresso aqui.</span></div>}
        </div>
      </div>
      <div className="section-block calendar-block">
        <div className="section-heading"><div><p className="eyebrow">AGENDA</p><h2>Próximos eventos</h2></div><button className="icon-button" aria-label="Ver DJs" onClick={() => onNavigate("DJs")}><CalendarDays size={17} /></button></div>
        <div className="event-list">{events.map((event, index) => {
          const date = new Date(`${event.event_date}T12:00:00`);
          const dj = event.dj_id ? djById.get(event.dj_id) : null;
          return <button className={`event-row ${selectedEventIndex === index ? "selected" : ""}`} key={event.id} onClick={() => setSelectedEvent(index)}><div className={`date-tile ${eventTones[index % eventTones.length]}`}><strong>{date.toLocaleDateString("pt-BR", { day: "2-digit" })}</strong><span>{date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase()}</span></div><div className="event-copy"><strong>{event.event_name}</strong><span>{dj ? displayDjName(dj) : "Evento"} · {event.location || "Local a confirmar"}</span></div><img src={dj?.avatar_url || images.djFour} alt="" /><ChevronRight size={15} className="event-arrow" /></button>;
        })}
        {events.length === 0 && <div className="empty-management"><strong>Agenda vazia</strong><span>Seus próximos eventos aparecerão aqui.</span></div>}</div>
      </div>
    </section>
  </div>;
}
