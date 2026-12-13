import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  ListTodo,
  MapPin,
  Plus,
  StickyNote,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth";
import type { Tables } from "../integrations/supabase/types";
import {
  appWorkerResource,
  createAppResource,
  deleteAppResource,
  listAppResources,
  updateAppResource,
} from "../features/app/lib/workerApi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import "./AgendaPage.css";

type AgendaRecord = Tables<"agenda_items">;
type EventRecord = Pick<
  Tables<"admin_events">,
  | "id"
  | "event_name"
  | "event_date"
  | "event_time"
  | "location"
  | "venue"
  | "city"
  | "description"
  | "dj_id"
  | "status"
>;
type ProjectCalendarRecord = {
  id: string;
  title: string;
  suggested_date: string | null;
  theme: string;
  objective: string;
  project_id?: string;
};
type DjRecord = Pick<Tables<"djs">, "id" | "artist_name" | "full_name">;
type View = "calendar" | "kanban" | "notes";
type ItemKind = "event" | "commitment" | "task" | "note";
type CalendarEntry = {
  id: string;
  title: string;
  date: Date;
  kind: "event" | "commitment" | "task" | "project";
  description: string | null;
  location: string | null;
  time: string | null;
  status: string;
  djNames?: string[];
};

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const BOARD_COLUMNS = [
  { id: "todo", label: "A fazer" },
  { id: "in_progress", label: "Em andamento" },
  { id: "completed", label: "Concluído" },
] as const;
const KIND_LABELS: Record<ItemKind, string> = {
  event: "Evento",
  commitment: "Compromisso",
  task: "Tarefa",
  note: "Anotação",
};

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateTimeInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function monthRange(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return { start: dateKey(start), end: dateKey(end) };
}

function normalizeBoardStatus(status: string) {
  const normalized = status.toLowerCase();
  if (["completed", "complete", "done", "concluído", "concluido"].includes(normalized))
    return "completed";
  if (["in_progress", "in progress", "doing", "em andamento"].includes(normalized))
    return "in_progress";
  return "todo";
}

function formatTime(date: Date) {
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function displayStatus(status: string) {
  return (
    BOARD_COLUMNS.find((column) => column.id === normalizeBoardStatus(status))?.label ?? status
  );
}

function agendaEntryKind(category: string | null): CalendarEntry["kind"] {
  const normalized = category?.toLowerCase();
  if (normalized === "event") return "event";
  if (normalized === "commitment" || normalized === "meeting") return "commitment";
  return "task";
}

function localEventDate(date: string) {
  return new Date(`${date}T12:00:00`);
}

export default function AgendaPage() {
  const { user } = useAuth();
  const [view, setView] = useState<View>("calendar");
  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [agendaItems, setAgendaItems] = useState<AgendaRecord[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [projectItems, setProjectItems] = useState<ProjectCalendarRecord[]>([]);
  const [eventDjNames, setEventDjNames] = useState<Record<string, string[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [dataNotice, setDataNotice] = useState("");
  const [feedback, setFeedback] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formKind, setFormKind] = useState<ItemKind>("event");
  const [editingItem, setEditingItem] = useState<AgendaRecord | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formDate, setFormDate] = useState(() => dateTimeInput(new Date()));
  const [formLocation, setFormLocation] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) {
      setLoadError("Entre na sua conta para acessar a agenda.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError("");
    setDataNotice("");
    const { start, end } = monthRange(currentMonth);
    try {
      const [eventResult, agendaResult, projectResult, associationResult, djResult] =
        await Promise.all([
          listAppResources<EventRecord>("admin-events", {
            user_id: user.id,
            order: "event_date",
            direction: "asc",
            limit: 500,
          }),
          listAppResources<AgendaRecord>(appWorkerResource("agenda"), {
            order: "date",
            direction: "asc",
            limit: 500,
          }),
          listAppResources<ProjectCalendarRecord>("service-calendar-items", {
            order: "suggested_date",
            direction: "asc",
            limit: 500,
          }),
          listAppResources<{ event_id: string; dj_id: string }>("event-djs", { limit: 500 }),
          listAppResources<DjRecord>("djs", { limit: 500 }),
        ]);
      const eventRows = eventResult.data.filter(
        (event) => event.event_date >= start && event.event_date < end,
      );
      const projectRows = projectResult.data.filter(
        (item) => item.suggested_date && item.suggested_date >= start && item.suggested_date < end,
      );
      const eventIds = new Set(eventRows.map((event) => event.id));
      const associations = associationResult.data.filter((association) =>
        eventIds.has(association.event_id),
      );
      const namesByDjId = new Map(
        djResult.data.map((dj) => [dj.id, dj.artist_name || dj.full_name]),
      );
      const associationNames = new Map<string, string[]>();
      for (const event of eventRows) {
        const djIdsForEvent = new Set([
          ...(event.dj_id ? [event.dj_id] : []),
          ...associations
            .filter((association) => association.event_id === event.id)
            .map((association) => association.dj_id),
        ]);
        associationNames.set(
          event.id,
          [...djIdsForEvent].flatMap((djId) => {
            const name = namesByDjId.get(djId);
            return name ? [name] : [];
          }),
        );
      }
      setAgendaItems(agendaResult.data);
      setEvents(eventRows);
      setProjectItems(projectRows);
      setEventDjNames(Object.fromEntries(associationNames));
      setDataNotice("");
      setIsLoading(false);
    } catch (error) {
      console.error("Não foi possível carregar a agenda pelo Worker:", error);
      setLoadError(
        "Não foi possível carregar a agenda. Verifique as permissões e tente novamente.",
      );
      setIsLoading(false);
    }
  }, [currentMonth, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const entries = useMemo<CalendarEntry[]>(
    () =>
      [
        ...events.map((event) => ({
          id: `event-${event.id}`,
          title: event.event_name,
          date: localEventDate(event.event_date),
          kind: "event" as const,
          description: event.description,
          location: event.location || event.venue || event.city,
          time: event.event_time?.slice(0, 5) ?? null,
          status: event.status || "pending",
          djNames: eventDjNames[event.id] ?? [],
        })),
        ...agendaItems
          .filter((item) => item.category?.toLowerCase() !== "note")
          .map((item) => ({
            id: `agenda-${item.id}`,
            title: item.title,
            date: new Date(item.date),
            kind: agendaEntryKind(item.category),
            description: item.description,
            location: null,
            time: null,
            status: item.status,
          })),
        ...projectItems
          .filter((item) => item.suggested_date)
          .map((item) => ({
            id: `project-${item.id}`,
            title: item.title,
            date: localEventDate(item.suggested_date!),
            kind: "project" as const,
            description: [item.project_id, item.theme, item.objective].filter(Boolean).join(" · "),
            location: null,
            time: null,
            status: "scheduled",
          })),
      ].sort((a, b) => a.date.getTime() - b.date.getTime()),
    [agendaItems, eventDjNames, events, projectItems],
  );

  const monthDays = useMemo(() => {
    const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const gridStart = new Date(
      firstDay.getFullYear(),
      firstDay.getMonth(),
      firstDay.getDate() - mondayOffset,
    );
    return Array.from(
      { length: 42 },
      (_, index) =>
        new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index),
    );
  }, [currentMonth]);

  const selectedDayEntries = entries.filter(
    (entry) => dateKey(entry.date) === dateKey(selectedDay),
  );
  const kanbanItems = agendaItems.filter((item) => item.category?.toLowerCase() !== "note");
  const notes = agendaItems.filter((item) => item.category?.toLowerCase() === "note");

  function openCreateDialog(kind: ItemKind) {
    setEditingItem(null);
    setFormKind(kind);
    setFormTitle("");
    setFormDescription("");
    setFormDate(
      dateTimeInput(
        new Date(selectedDay.getFullYear(), selectedDay.getMonth(), selectedDay.getDate(), 12),
      ),
    );
    setFormLocation("");
    setDialogOpen(true);
  }

  function openEditNote(item: AgendaRecord) {
    setEditingItem(item);
    setFormKind("note");
    setFormTitle(item.title);
    setFormDescription(item.description ?? "");
    setFormDate(dateTimeInput(new Date(item.date)));
    setFormLocation("");
    setDialogOpen(true);
  }

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setIsSaving(true);
    const date = new Date(formDate);

    if (formKind === "event") {
      try {
        await createAppResource<EventRecord>("admin-events", {
          user_id: user.id,
          title: formTitle,
          event_name: formTitle,
          event_date: dateKey(date),
          event_time: `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:00`,
          location: formLocation || null,
          description: formDescription || null,
          status: "pending",
        });
      } catch (error) {
        console.error("Não foi possível criar o evento:", error);
        setFeedback("Não foi possível salvar o evento. Confira as permissões da tabela.");
        setIsSaving(false);
        return;
      }
    } else {
      const payload = {
        title: formTitle,
        description: formDescription || null,
        date: date.toISOString(),
        category: formKind === "note" ? "note" : formKind,
      };
      try {
        if (editingItem) {
          await updateAppResource<AgendaRecord>(
            appWorkerResource("agenda"),
            editingItem.id,
            payload,
          );
        } else {
          await createAppResource<AgendaRecord>(appWorkerResource("agenda"), {
            ...payload,
            status: "todo",
          });
        }
      } catch (error) {
        console.error("Não foi possível salvar o item da agenda:", error);
        setFeedback("Não foi possível salvar o item. Confira as permissões da tabela.");
        setIsSaving(false);
        return;
      }
    }

    setDialogOpen(false);
    setFeedback(`${KIND_LABELS[formKind]} salvo.`);
    setIsSaving(false);
    await loadData();
  }

  async function updateItemStatus(item: AgendaRecord, status: string) {
    if (!user) return;
    try {
      await updateAppResource<AgendaRecord>(appWorkerResource("agenda"), item.id, { status });
    } catch (error) {
      console.error("Não foi possível atualizar o status:", error);
      setFeedback("Não foi possível mover o item no Kanban. Confira as permissões de acesso.");
      return;
    }
    setAgendaItems((items) =>
      items.map((current) => (current.id === item.id ? { ...current, status } : current)),
    );
  }

  async function deleteNote(item: AgendaRecord) {
    if (!user || !window.confirm(`Excluir a anotação “${item.title}”?`)) return;
    try {
      await deleteAppResource(appWorkerResource("agenda"), item.id);
    } catch (error) {
      console.error("Não foi possível excluir a anotação:", error);
      setFeedback("Não foi possível excluir a anotação. Confira as permissões de acesso.");
      return;
    }
    setDialogOpen(false);
    setFeedback("Anotação excluída.");
    await loadData();
  }

  function changeMonth(direction: number) {
    const nextMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + direction, 1);
    setCurrentMonth(nextMonth);
    if (
      selectedDay.getMonth() !== nextMonth.getMonth() ||
      selectedDay.getFullYear() !== nextMonth.getFullYear()
    ) {
      setSelectedDay(new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 1));
    }
  }

  return (
    <div className="agenda-page">
      <header className="agenda-header">
        <div>
          <p className="agenda-eyebrow">ORGANIZE SEU TEMPO</p>
          <h1>Agenda</h1>
          <p className="agenda-subtitle">
            Eventos, compromissos, tarefas e anotações no mesmo lugar.
          </p>
        </div>
        <button
          className="agenda-primary"
          onClick={() =>
            openCreateDialog(view === "kanban" ? "task" : view === "notes" ? "note" : "event")
          }
        >
          <Plus size={17} /> Novo item
        </button>
      </header>

      <div className="agenda-tabs" role="tablist" aria-label="Visualizações da agenda">
        <button
          role="tab"
          aria-selected={view === "calendar"}
          className={view === "calendar" ? "active" : ""}
          onClick={() => setView("calendar")}
        >
          <CalendarDays size={16} /> Calendário
        </button>
        <button
          role="tab"
          aria-selected={view === "kanban"}
          className={view === "kanban" ? "active" : ""}
          onClick={() => setView("kanban")}
        >
          <ListTodo size={16} /> Kanban <span>{kanbanItems.length}</span>
        </button>
        <button
          role="tab"
          aria-selected={view === "notes"}
          className={view === "notes" ? "active" : ""}
          onClick={() => setView("notes")}
        >
          <StickyNote size={16} /> Notas <span>{notes.length}</span>
        </button>
      </div>

      {feedback && (
        <p className="agenda-feedback" role="status">
          {feedback}
        </p>
      )}
      {dataNotice && (
        <p className="agenda-notice" role="status">
          {dataNotice}
        </p>
      )}
      {loadError ? (
        <div className="agenda-empty" role="alert">
          {loadError}
        </div>
      ) : isLoading ? (
        <div className="agenda-empty" role="status">
          Carregando agenda...
        </div>
      ) : (
        <>
          {view === "calendar" && (
            <div className="agenda-calendar-layout">
              <section className="agenda-panel agenda-calendar-panel">
                <div className="agenda-calendar-toolbar">
                  <div className="agenda-month-nav">
                    <button aria-label="Mês anterior" onClick={() => changeMonth(-1)}>
                      <ChevronLeft size={18} />
                    </button>
                    <h2>
                      {currentMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
                    </h2>
                    <button aria-label="Próximo mês" onClick={() => changeMonth(1)}>
                      <ChevronRight size={18} />
                    </button>
                  </div>
                  <button
                    className="agenda-today"
                    onClick={() => {
                      const today = new Date();
                      setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                      setSelectedDay(today);
                    }}
                  >
                    Hoje
                  </button>
                </div>
                <div className="agenda-calendar-grid">
                  {WEEKDAYS.map((day) => (
                    <span className="agenda-weekday" key={day}>
                      {day}
                    </span>
                  ))}
                  {monthDays.map((day) => {
                    const key = dateKey(day);
                    const dayEntries = entries.filter((entry) => dateKey(entry.date) === key);
                    return (
                      <button
                        key={key}
                        className={`agenda-day ${day.getMonth() !== currentMonth.getMonth() ? "outside" : ""} ${dateKey(selectedDay) === key ? "selected" : ""} ${dateKey(new Date()) === key ? "today" : ""}`}
                        onClick={() => {
                          setSelectedDay(day);
                          if (day.getMonth() !== currentMonth.getMonth())
                            setCurrentMonth(new Date(day.getFullYear(), day.getMonth(), 1));
                        }}
                      >
                        <span className="agenda-day-number">{day.getDate()}</span>
                        <span className="agenda-day-dots" aria-label={`${dayEntries.length} itens`}>
                          {dayEntries.slice(0, 3).map((entry) => (
                            <i className={`dot-${entry.kind}`} key={entry.id} />
                          ))}
                        </span>
                        {dayEntries.length > 0 && <small>{dayEntries.length}</small>}
                      </button>
                    );
                  })}
                </div>
                <div className="agenda-legend">
                  <span>
                    <i className="dot-event" /> Eventos
                  </span>
                  <span>
                    <i className="dot-commitment" /> Compromissos
                  </span>
                  <span>
                    <i className="dot-project" /> Projetos
                  </span>
                </div>
              </section>

              <aside className="agenda-panel agenda-day-panel">
                <div className="agenda-day-heading">
                  <div>
                    <p className="agenda-eyebrow">COMPROMISSOS DO DIA</p>
                    <h2>
                      {selectedDay.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}
                    </h2>
                  </div>
                  <button
                    className="agenda-icon-button"
                    aria-label="Criar compromisso"
                    onClick={() => openCreateDialog("commitment")}
                  >
                    <Plus size={18} />
                  </button>
                </div>
                <p className="agenda-day-year">
                  {selectedDay.toLocaleDateString("pt-BR", { weekday: "long", year: "numeric" })}
                </p>
                {selectedDayEntries.length ? (
                  <div className="agenda-entry-list">
                    {selectedDayEntries.map((entry) => (
                      <article className={`agenda-entry entry-${entry.kind}`} key={entry.id}>
                        <div className="agenda-entry-time">
                          {entry.time || (entry.kind === "task" ? "Tarefa" : "Dia todo")}
                        </div>
                        <div className="agenda-entry-content">
                          <span className="agenda-entry-type">
                            {entry.kind === "project"
                              ? "PROJETO"
                              : entry.kind === "event"
                                ? "EVENTO"
                                : entry.kind === "commitment"
                                  ? "COMPROMISSO"
                                  : "TAREFA"}
                          </span>
                          <strong>{entry.title}</strong>
                          {entry.description && <p>{entry.description}</p>}
                          {entry.location && (
                            <span className="agenda-entry-meta">
                              <MapPin size={13} /> {entry.location}
                            </span>
                          )}
                          {entry.djNames?.length ? (
                            <span className="agenda-entry-meta">{entry.djNames.join(", ")}</span>
                          ) : null}
                        </div>
                        <span className="agenda-entry-status">{displayStatus(entry.status)}</span>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="agenda-empty agenda-day-empty">
                    <CalendarDays size={24} />
                    <strong>Nada marcado para este dia</strong>
                    <span>Adicione um evento ou compromisso para organizar sua agenda.</span>
                    <button onClick={() => openCreateDialog("commitment")}>
                      <Plus size={15} /> Adicionar compromisso
                    </button>
                  </div>
                )}
              </aside>
            </div>
          )}

          {view === "kanban" && (
            <div className="agenda-kanban">
              {BOARD_COLUMNS.map((column) => {
                const columnItems = kanbanItems.filter(
                  (item) => normalizeBoardStatus(item.status) === column.id,
                );
                return (
                  <section
                    className="agenda-kanban-column"
                    key={column.id}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const item = kanbanItems.find(
                        (candidate) => candidate.id === event.dataTransfer.getData("text/plain"),
                      );
                      if (item) void updateItemStatus(item, column.id);
                    }}
                  >
                    <header>
                      <div>
                        <span className={`kanban-dot ${column.id}`} />
                        <h2>{column.label}</h2>
                      </div>
                      <span className="kanban-count">{columnItems.length}</span>
                    </header>
                    {columnItems.length ? (
                      <div className="agenda-kanban-list">
                        {columnItems.map((item) => (
                          <article
                            className="agenda-task-card"
                            key={item.id}
                            draggable
                            onDragStart={(event) =>
                              event.dataTransfer.setData("text/plain", item.id)
                            }
                          >
                            <div className="agenda-task-top">
                              <span>
                                {item.category === "commitment" || item.category === "meeting"
                                  ? "COMPROMISSO"
                                  : "TAREFA"}
                              </span>
                              <span>
                                <Clock3 size={12} />{" "}
                                {new Date(item.date).toLocaleDateString("pt-BR", {
                                  day: "2-digit",
                                  month: "short",
                                })}
                              </span>
                            </div>
                            <h3>{item.title}</h3>
                            {item.description && <p>{item.description}</p>}
                            <label className="agenda-status-control">
                              Mover para
                              <select
                                aria-label={`Status de ${item.title}`}
                                value={normalizeBoardStatus(item.status)}
                                onChange={(event) =>
                                  void updateItemStatus(item, event.target.value)
                                }
                              >
                                <option value="todo">A fazer</option>
                                <option value="in_progress">Em andamento</option>
                                <option value="completed">Concluído</option>
                              </select>
                            </label>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="agenda-column-empty">Nenhum item por aqui.</div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {view === "notes" && (
            <section className="agenda-notes-panel">
              <div className="agenda-notes-heading">
                <div>
                  <p className="agenda-eyebrow">SEU PLANNER</p>
                  <h2>Anotações</h2>
                  <p>Ideias, lembretes e referências para não perder de vista.</p>
                </div>
                <button className="agenda-secondary" onClick={() => openCreateDialog("note")}>
                  <Plus size={16} /> Nova anotação
                </button>
              </div>
              {notes.length ? (
                <div className="agenda-notes-grid">
                  {notes.map((note) => (
                    <button
                      className="agenda-note-card"
                      key={note.id}
                      onClick={() => openEditNote(note)}
                    >
                      <div>
                        <StickyNote size={17} />
                        <span>
                          {new Date(note.updated_at).toLocaleDateString("pt-BR", {
                            day: "2-digit",
                            month: "short",
                          })}
                        </span>
                      </div>
                      <h3>{note.title}</h3>
                      <p>{note.description || "Sem detalhes adicionais."}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="agenda-empty agenda-notes-empty">
                  <FileText size={26} />
                  <strong>Seu planner está vazio</strong>
                  <span>Registre ideias e lembretes para consultar depois.</span>
                  <button onClick={() => openCreateDialog("note")}>
                    <Plus size={15} /> Criar primeira anotação
                  </button>
                </div>
              )}
            </section>
          )}
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="agenda-dialog">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Editar anotação" : `Novo ${KIND_LABELS[formKind].toLowerCase()}`}
            </DialogTitle>
            <DialogDescription>
              Salve este item no seu workspace para vê-lo na agenda.
            </DialogDescription>
          </DialogHeader>
          {!editingItem && (
            <div className="agenda-kind-picker" aria-label="Tipo de item">
              {(["event", "commitment", "task", "note"] as ItemKind[]).map((kind) => (
                <button
                  type="button"
                  key={kind}
                  className={formKind === kind ? "active" : ""}
                  onClick={() => setFormKind(kind)}
                >
                  {KIND_LABELS[kind]}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={(event) => void saveItem(event)} className="agenda-form">
            <label>
              Título
              <Input
                required
                maxLength={120}
                value={formTitle}
                onChange={(event) => setFormTitle(event.target.value)}
                placeholder="Ex.: Reunião de produção"
              />
            </label>
            <label>
              {formKind === "note" ? "Anotação" : "Descrição"}
              <Textarea
                value={formDescription}
                onChange={(event) => setFormDescription(event.target.value)}
                rows={4}
                placeholder={
                  formKind === "note"
                    ? "Registre uma ideia, referência ou lembrete..."
                    : "Detalhes adicionais"
                }
              />
            </label>
            <label>
              {formKind === "note" ? "Data da anotação" : "Data e horário"}
              <Input
                required
                type="datetime-local"
                value={formDate}
                onChange={(event) => setFormDate(event.target.value)}
              />
            </label>
            {formKind === "event" && (
              <label>
                Local
                <Input
                  maxLength={160}
                  value={formLocation}
                  onChange={(event) => setFormLocation(event.target.value)}
                  placeholder="Endereço ou espaço"
                />
              </label>
            )}
            <DialogFooter className="agenda-form-footer">
              {editingItem && (
                <button
                  type="button"
                  className="agenda-delete-note"
                  onClick={() => void deleteNote(editingItem)}
                >
                  Excluir anotação
                </button>
              )}
              <button type="submit" className="agenda-primary" disabled={isSaving}>
                <Check size={16} /> {isSaving ? "Salvando..." : "Salvar"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
