import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FolderKanban,
  Grid2X2,
  ListMusic,
  MoreHorizontal,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth";
import type { Tables } from "../integrations/supabase/types";
import {
  appWorkerResource,
  createAppResource,
  listAppResources,
} from "../features/app/lib/workerApi";

type Project = Pick<
  Tables<"user_projects">,
  "id" | "title" | "theme" | "progress" | "status" | "updated_at" | "shared_with_admin"
>;

const coverClasses = ["cover-one", "cover-two", "cover-three", "cover-four"];
const statuses = ["Todos", "Em andamento", "Aguardando", "Encerrados"];

function projectStatus(status: string) {
  const normalized = status.toLowerCase();
  if (["completed", "complete", "concluído", "concluido", "done"].includes(normalized))
    return "Concluído";
  if (["pending", "waiting", "paused", "aguardando"].includes(normalized)) return "Aguardando";
  if (["new", "novo"].includes(normalized)) return "Novo";
  return "Em andamento";
}

function statusClass(status: string) {
  if (status === "Concluído" || status === "Em andamento") return "teal-pill";
  if (status === "Aguardando") return "peach-pill";
  return "neutral-pill";
}

export default function ProjectsPage() {
  const { user } = useAuth();
  const [view, setView] = useState<"cards" | "list">("cards");
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({ title: "", theme: "", description: "" });

  useEffect(() => {
    let active = true;

    async function loadProjects() {
      if (!user) {
        setLoadError("Não foi possível identificar a sessão atual.");
        setIsLoading(false);
        return;
      }

      try {
        const result = await listAppResources<Project>(appWorkerResource("projects"), {
          order: "updated_at",
          direction: "desc",
        });
        if (!active) return;
        setProjects(result.data);
        setIsLoading(false);
      } catch (error) {
        console.error("Não foi possível carregar os projetos pelo Worker:", error);
        setLoadError("Não foi possível carregar os projetos no Worker. Verifique o deploy.");
        setIsLoading(false);
      }
    }

    void loadProjects();
    return () => {
      active = false;
    };
  }, [user]);

  const filteredProjects = useMemo(
    () =>
      projects.filter((project) => {
        const matchesQuery = `${project.title} ${project.theme}`
          .toLowerCase()
          .includes(query.toLowerCase());
        const status = projectStatus(project.status);
        const matchesStatus =
          statusFilter === "Todos" ||
          (statusFilter === "Em andamento" && status === "Em andamento") ||
          (statusFilter === "Aguardando" && status === "Aguardando") ||
          (statusFilter === "Encerrados" && status === "Concluído");
        return matchesQuery && matchesStatus;
      }),
    [projects, query, statusFilter],
  );
  const activeCount = projects.filter(
    (project) => projectStatus(project.status) === "Em andamento",
  ).length;
  const waitingCount = projects.filter(
    (project) => projectStatus(project.status) === "Aguardando",
  ).length;
  const completedCount = projects.filter(
    (project) => projectStatus(project.status) === "Concluído",
  ).length;

  async function createProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      setActionError("Entre na sua conta para criar um projeto.");
      return;
    }

    try {
      const data = await createAppResource<Project>(appWorkerResource("projects"), {
        title: projectForm.title.trim(),
        theme: projectForm.theme.trim(),
        description: projectForm.description.trim() || null,
      });
      setProjects((current) => [data, ...current]);
      setProjectForm({ title: "", theme: "", description: "" });
      setIsFormOpen(false);
      setActionError("");
    } catch (error) {
      console.error("Não foi possível criar o projeto no Worker:", error);
      setActionError("Não foi possível criar o projeto no Worker.");
    }
  }

  if (isLoading) {
    return (
      <div className="management-page">
        <p role="status">Carregando projetos...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="management-page">
        <div className="empty-management" role="alert">
          {loadError}
        </div>
      </div>
    );
  }

  return (
    <div className="management-page">
      <section className="management-header">
        <div>
          <p className="eyebrow">WORKSPACE · PROJETOS</p>
          <h1>Projetos</h1>
          <p className="page-subtitle">
            Acompanhe cada parceria da primeira conversa à entrega final.
          </p>
        </div>
        <button className="primary-button" onClick={() => setIsFormOpen(true)}>
          <Plus size={17} /> Novo projeto
        </button>
      </section>
      {actionError && <p role="alert">{actionError}</p>}
      <section className="metric-grid">
        <div className="metric-card metric-featured">
          <div className="metric-icon">
            <FolderKanban size={18} />
          </div>
          <span>Projetos em andamento</span>
          <strong>{activeCount}</strong>
          <small>
            <ArrowUpRight size={13} /> {projects.length} no total
          </small>
        </div>
        <div className="metric-card">
          <div className="metric-icon soft-coral">
            <Clock3 size={18} />
          </div>
          <span>Aguardando</span>
          <strong>{waitingCount}</strong>
          <small className="neutral-small">projetos pausados ou pendentes</small>
        </div>
        <div className="metric-card">
          <div className="metric-icon soft-peach">
            <CheckCircle2 size={18} />
          </div>
          <span>Concluídos</span>
          <strong>{completedCount}</strong>
          <small>
            <Clock3 size={13} /> finalizados
          </small>
        </div>
        <div className="metric-card">
          <div className="metric-icon soft-blue">
            <Sparkles size={18} />
          </div>
          <span>Projetos registrados</span>
          <strong>{projects.length}</strong>
          <small className="neutral-small">dados do seu workspace</small>
        </div>
      </section>
      <div className="management-toolbar">
        <div className="filter-tabs">
          {statuses.map((status) => (
            <button
              key={status}
              className={statusFilter === status ? "active" : ""}
              onClick={() => setStatusFilter(status)}
            >
              {status}
              {status === "Aguardando" && <em>{waitingCount}</em>}
            </button>
          ))}
        </div>
        <div className="toolbar-actions">
          <div className="inline-search">
            <Search size={15} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar projeto"
            />
          </div>
          <button className="icon-button" aria-label="Filtros">
            <SlidersHorizontal size={16} />
          </button>
          <div className="view-toggle">
            <button
              className={view === "cards" ? "active" : ""}
              onClick={() => setView("cards")}
              aria-label="Visualizar em cartões"
            >
              <Grid2X2 size={15} />
            </button>
            <button
              className={view === "list" ? "active" : ""}
              onClick={() => setView("list")}
              aria-label="Visualizar em lista"
            >
              <ListMusic size={15} />
            </button>
          </div>
        </div>
      </div>
      {view === "cards" ? (
        <div className="project-management-grid">
          {filteredProjects.map((project, index) => {
            const progress = Math.max(0, Math.min(100, project.progress));
            const status = projectStatus(project.status);
            return (
              <button className="management-project-card" key={project.id}>
                <div className={`project-card-cover ${coverClasses[index % coverClasses.length]}`}>
                  <span>{project.title.slice(0, 2).toUpperCase()}</span>
                  <MoreHorizontal size={17} />
                </div>
                <div className="management-card-body">
                  <div className="card-topline">
                    <span className={`status-pill ${statusClass(status)}`}>{status}</span>
                    <span className="card-date">
                      Atualizado {new Date(project.updated_at).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                  <h3>{project.title}</h3>
                  <p>{project.theme || "Projeto"}</p>
                  <div className="card-stage">
                    <span>Progresso</span>
                    <strong>{progress}%</strong>
                  </div>
                  <div className="wide-progress">
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <div className="card-footer">
                    <span>
                      {project.shared_with_admin ? "Compartilhado com a equipe" : "Projeto pessoal"}
                    </span>
                    <span>
                      ver projeto <ArrowRight size={13} />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="project-table">
          {filteredProjects.map((project, index) => {
            const progress = Math.max(0, Math.min(100, project.progress));
            const status = projectStatus(project.status);
            return (
              <div className="project-table-row" key={project.id}>
                <div className={`project-cover ${coverClasses[index % coverClasses.length]}`}>
                  <span>{project.title.slice(0, 2).toUpperCase()}</span>
                </div>
                <div className="project-info">
                  <strong>{project.title}</strong>
                  <span>{project.theme || "Projeto"}</span>
                </div>
                <span className="table-stage">
                  {project.shared_with_admin ? "Compartilhado" : "Pessoal"}
                </span>
                <div className="table-progress">
                  <div>
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <small>{progress}%</small>
                </div>
                <span className={`status-pill ${statusClass(status)}`}>{status}</span>
                <ArrowRight size={15} />
              </div>
            );
          })}
        </div>
      )}
      {filteredProjects.length === 0 && (
        <div className="empty-management">
          <FolderKanban size={24} />
          <strong>Nenhum projeto encontrado</strong>
          <span>Tente outro termo ou filtro.</span>
        </div>
      )}
      {isFormOpen && (
        <div className="modal-backdrop">
          <form className="dj-form-modal" onSubmit={createProject}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">WORKSPACE · PROJETOS</span>
                <h2>Novo projeto</h2>
              </div>
              <button type="button" onClick={() => setIsFormOpen(false)} aria-label="Fechar">
                <X size={18} />
              </button>
            </div>
            <div className="form-grid">
              <label>
                Nome do projeto
                <input
                  required
                  value={projectForm.title}
                  onChange={(event) =>
                    setProjectForm({ ...projectForm, title: event.target.value })
                  }
                />
              </label>
              <label>
                Área / tema
                <input
                  required
                  value={projectForm.theme}
                  onChange={(event) =>
                    setProjectForm({ ...projectForm, theme: event.target.value })
                  }
                />
              </label>
              <label>
                Descrição
                <input
                  value={projectForm.description}
                  onChange={(event) =>
                    setProjectForm({ ...projectForm, description: event.target.value })
                  }
                />
              </label>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="profile-secondary"
                onClick={() => setIsFormOpen(false)}
              >
                Cancelar
              </button>
              <button className="primary-button" type="submit">
                Criar projeto
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
