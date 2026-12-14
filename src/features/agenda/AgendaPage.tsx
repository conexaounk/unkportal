import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  ListTodo,
  MapPin,
  Plus,
  StickyNote,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth";
import type { Tables } from "@/integrations/supabase/types";
import {
  appWorkerResource,
  createAppResource,
  deleteAppResource,
  listAppResources,
  updateAppResource,
} from "@/features/app/lib/workerApi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AgendaKanbanBoard } from "./components/AgendaKanbanBoard";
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
type CalendarMode = "month" | "week" | "day";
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
  const start = new Date(date.getFullYear(), date.getMonth(), -6);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 8);
  return { start: dateKey(start), end: dateKey(end) };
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
  const [calendarMode, setCalendarMode] = useState<CalendarMode>("week");
  const [visibleKinds, setVisibleKinds] = useState<Record<CalendarEntry["kind"], boolean>>({
    event: true,
    commitment: true,
    task: true,
    project: true,
  });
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
  const loadRequestId = useRef(0);

  const loadData = useCallback(async () => {
    const requestId = ++loadRequestId.current;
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
      if (requestId !== loadRequestId.current) return;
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
      if (requestId !== loadRequestId.current) return;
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

  const filteredEntries = entries.filter((entry) => visibleKinds[entry.kind]);
  const selectedDayEntries = filteredEntries.filter(
    (entry) => dateKey(entry.date) === dateKey(selectedDay),
  );
  const calendarDays = useMemo(() => {
    if (calendarMode === "month") return monthDays;
    if (calendarMode === "day") return [selectedDay];
    const mondayOffset = (selectedDay.getDay() + 6) % 7;
    const monday = new Date(
      selectedDay.getFullYear(),
      selectedDay.getMonth(),
      selectedDay.getDate() - mondayOffset,
    );
    return Array.from(
      { length: 7 },
      (_, index) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index),
    );
  }, [calendarMode, monthDays, selectedDay]);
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

  async function createAgendaTask(title: string, status: string) {
    if (!user) return false;
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);
    try {
      const task = await createAppResource<AgendaRecord>(appWorkerResource("agenda"), {
        title,
        description: null,
        date: dueDate.toISOString(),
        category: "task",
        status,
      });
      setAgendaItems((items) => [task, ...items]);
      setFeedback("Tarefa criada.");
      return true;
    } catch (error) {
      console.error("Não foi possível criar a tarefa:", error);
      setFeedback("Não foi possível criar a tarefa. Confira as permissões de acesso.");
      return false;
    }
  }

  async function updateItemStatus(item: Pick<AgendaRecord, "id">, status: string) {
    if (!user) return false;
    try {
      await updateAppResource<AgendaRecord>(appWorkerResource("agenda"), item.id, { status });
    } catch (error) {
      console.error("Não foi possível atualizar o status:", error);
      setFeedback("Não foi possível mover o item no Kanban. Confira as permissões de acesso.");
      return false;
    }
    setAgendaItems((items) =>
      items.map((current) => (current.id === item.id ? { ...current, status } : current)),
    );
    return true;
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

  function changePeriod(direction: number) {
    if (calendarMode === "month") {
      changeMonth(direction);
      return;
    }
    const dayStep = calendarMode === "week" ? 7 : 1;
    const nextDay = new Date(
      selectedDay.getFullYear(),
      selectedDay.getMonth(),
      selectedDay.getDate() + direction * dayStep,
    );
    setSelectedDay(nextDay);
    setCurrentMonth(new Date(nextDay.getFullYear(), nextDay.getMonth(), 1));
  }

  function goToToday() {
    const today = new Date();
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDay(today);
  }

  return (
    <div className={`agenda-page ${view === "calendar" ? "agenda-page-calendar" : ""}`}>
      <aside className="agenda-sidebar">
        <div className="agenda-sidebar-brand">
          <span>
            <CalendarDays size={17} />
          </span>
          <div>
            <strong>UNK</strong>
            <small>CALENDÁRIO</small>
          </div>
        </div>
        <section className="agenda-mini-calendar" aria-label="Calendário mensal">
          <header>
            <h2>{currentMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</h2>
            <div>
              <button aria-label="Mês anterior" onClick={() => changeMonth(-1)}>
                <ChevronLeft size={14} />
              </button>
              <button aria-label="Próximo mês" onClick={() => changeMonth(1)}>
                <ChevronRight size={14} />
              </button>
            </div>
          </header>
          <div className="agenda-mini-grid">
            {["S", "T", "Q", "Q", "S", "S", "D"].map((day, index) => (
              <span className="agenda-mini-weekday" key={`${day}-${index}`}>
                {day}
              </span>
            ))}
            {monthDays.map((day) => {
              const key = dateKey(day);
              const hasEntries = filteredEntries.some((entry) => dateKey(entry.date) === key);
              return (
                <button
                  key={key}
                  aria-label={day.toLocaleDateString("pt-BR", { dateStyle: "full" })}
                  className={`agenda-mini-day ${day.getMonth() !== currentMonth.getMonth() ? "outside" : ""} ${dateKey(selectedDay) === key ? "selected" : ""} ${dateKey(new Date()) === key ? "today" : ""}`}
                  onClick={() => {
                    setSelectedDay(day);
                    if (day.getMonth() !== currentMonth.getMonth())
                      setCurrentMonth(new Date(day.getFullYear(), day.getMonth(), 1));
                  }}
                >
                  {day.getDate()}
                  {hasEntries && <i />}
                </button>
              );
            })}
          </div>
        </section>
        <section className="agenda-sidebar-section">
          <header>
            <span>MINHAS AGENDAS</span>
            <ChevronDown size={14} />
          </header>
          {(
            [
              ["event", "Eventos"],
              ["commitment", "Compromissos"],
              ["task", "Tarefas"],
              ["project", "Projetos"],
            ] as const
          ).map(([kind, label]) => (
            <label className="agenda-filter-row" key={kind}>
              <input
                type="checkbox"
                checked={visibleKinds[kind]}
                onChange={(event) =>
                  setVisibleKinds((current) => ({
                    ...current,
                    [kind]: event.currentTarget.checked,
                  }))
                }
              />
              <i className={`dot-${kind}`} />
              <span>{label}</span>
            </label>
          ))}
        </section>
        <section className="agenda-sidebar-section agenda-sidebar-views">
          <header>
            <span>VISUALIZAÇÕES</span>
            <ChevronDown size={14} />
          </header>
          <button
            className={view === "calendar" ? "active" : ""}
            onClick={() => setView("calendar")}
          >
            <CalendarDays size={15} /> Minha agenda
          </button>
          <button className={view === "kanban" ? "active" : ""} onClick={() => setView("kanban")}>
            <ListTodo size={15} /> Kanban <span>{kanbanItems.length}</span>
          </button>
          <button className={view === "notes" ? "active" : ""} onClick={() => setView("notes")}>
            <StickyNote size={15} /> Notas <span>{notes.length}</span>
          </button>
        </section>
        <section className="agenda-sidebar-section agenda-sidebar-categories">
          <header>
            <span>CATEGORIAS</span>
            <ChevronDown size={14} />
          </header>
          {(
            [
              ["event", "Eventos"],
              ["commitment", "Compromissos"],
              ["task", "Tarefas"],
              ["project", "Projetos"],
            ] as const
          ).map(([kind, label]) => (
            <p key={kind}>
              <i className={`dot-${kind}`} />
              {label}
              <span>{entries.filter((entry) => entry.kind === kind).length}</span>
            </p>
          ))}
        </section>
      </aside>
      <main className="agenda-workspace">
        <header className="agenda-header">
          <div>
            <p className="agenda-eyebrow">ORGANIZE SEU TEMPO</p>
            <h1>
              {view === "calendar" ? "Minha agenda" : view === "kanban" ? "Kanban" : "Anotações"}
            </h1>
            <p className="agenda-subtitle">
              {view === "calendar"
                ? `${selectedDayEntries.length} itens em ${selectedDay.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`
                : "Eventos, compromissos, tarefas e anotações no mesmo lugar."}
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
        {view === "calendar" && (
          <div className="agenda-calendar-toolbar">
            <div className="agenda-period-controls">
              <div className="agenda-month-nav">
                <button aria-label="Período anterior" onClick={() => changePeriod(-1)}>
                  <ChevronLeft size={18} />
                </button>
                <button aria-label="Próximo período" onClick={() => changePeriod(1)}>
                  <ChevronRight size={18} />
                </button>
                <h2>
                  {calendarMode === "month"
                    ? currentMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
                    : calendarMode === "week"
                      ? `${calendarDays[0].toLocaleDateString("pt-BR", { day: "numeric", month: "short" })} – ${calendarDays[6].toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" })}`
                      : selectedDay.toLocaleDateString("pt-BR", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                </h2>
              </div>
              <button className="agenda-today" onClick={goToToday}>
                Hoje
              </button>
            </div>
            <div
              className="agenda-calendar-modes"
              role="tablist"
              aria-label="Período do calendário"
            >
              {(["month", "week", "day"] as const).map((mode) => (
                <button
                  key={mode}
                  role="tab"
                  aria-selected={calendarMode === mode}
                  className={calendarMode === mode ? "active" : ""}
                  onClick={() => setCalendarMode(mode)}
                >
                  {mode === "month" ? "Mês" : mode === "week" ? "Semana" : "Dia"}
                </button>
              ))}
            </div>
          </div>
        )}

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
            {view === "calendar" &&
              (calendarMode === "month" ? (
                <div className="agenda-calendar-grid agenda-month-grid">
                  {WEEKDAYS.map((day) => (
                    <span className="agenda-weekday" key={day}>
                      {day}
                    </span>
                  ))}
                  {calendarDays.map((day) => {
                    const key = dateKey(day);
                    const dayEntries = filteredEntries.filter(
                      (entry) => dateKey(entry.date) === key,
                    );
                    return (
                      <button
                        key={key}
                        className={`agenda-day ${day.getMonth() !== currentMonth.getMonth() ? "outside" : ""} ${dateKey(selectedDay) === key ? "selected" : ""} ${dateKey(new Date()) === key ? "today" : ""}`}
                        onClick={() => {
                          setSelectedDay(day);
                          if (
                            day.getMonth() !== currentMonth.getMonth() ||
                            day.getFullYear() !== currentMonth.getFullYear()
                          ) {
                            setCurrentMonth(new Date(day.getFullYear(), day.getMonth(), 1));
                          }
                        }}
                      >
                        <span className="agenda-day-number">{day.getDate()}</span>
                        <span className="agenda-month-events">
                          {dayEntries.slice(0, 2).map((entry) => (
                            <span
                              className={`agenda-month-event entry-${entry.kind}`}
                              key={entry.id}
                            >
                              {entry.title}
                            </span>
                          ))}
                        </span>
                        {dayEntries.length > 0 && (
                          <small
                            className="agenda-month-count"
                            aria-label={`${dayEntries.length} itens`}
                          >
                            {dayEntries.length}
                          </small>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <section
                  className={`agenda-timeline ${calendarMode === "day" ? "single-day" : ""}`}
                >
                  <div className="agenda-timeline-head">
                    <span />
                    <div className="agenda-day-headers">
                      {calendarDays.map((day) => (
                        <button
                          key={dateKey(day)}
                          className={dateKey(selectedDay) === dateKey(day) ? "selected" : ""}
                          onClick={() => {
                            setSelectedDay(day);
                            if (
                              day.getMonth() !== currentMonth.getMonth() ||
                              day.getFullYear() !== currentMonth.getFullYear()
                            ) {
                              setCurrentMonth(new Date(day.getFullYear(), day.getMonth(), 1));
                            }
                          }}
                        >
                          <span>
                            {day.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}
                          </span>
                          <strong>{day.getDate()}</strong>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="agenda-timeline-body">
                    <div className="agenda-time-labels">
                      {Array.from({ length: 14 }, (_, index) => index + 7).map((hour) => (
                        <span key={hour}>{String(hour).padStart(2, "0")}:00</span>
                      ))}
                    </div>
                    <div className="agenda-day-columns">
                      {calendarDays.map((day) => {
                        const dayEntries = filteredEntries.filter(
                          (entry) => dateKey(entry.date) === dateKey(day),
                        );
                        return (
                          <div className="agenda-timeline-column" key={dateKey(day)}>
                            <div className="agenda-hour-lines" />
                            {dayEntries.map((entry) => {
                              const hour = entry.time ? Number(entry.time.slice(0, 2)) : 9;
                              const minute = entry.time ? Number(entry.time.slice(3, 5)) : 0;
                              const top = Math.max(0, (hour - 7) * 58 + (minute * 58) / 60 + 5);
                              return (
                                <article
                                  className={`agenda-timeline-event entry-${entry.kind}`}
                                  key={entry.id}
                                  style={{ top }}
                                >
                                  <strong>{entry.title}</strong>
                                  <span>
                                    {entry.time ||
                                      (entry.kind === "task" ? "Tarefa" : "Dia inteiro")}
                                  </span>
                                  {entry.location && (
                                    <small>
                                      <MapPin size={11} />
                                      {entry.location}
                                    </small>
                                  )}
                                </article>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              ))}

            {view === "kanban" && (
              <AgendaKanbanBoard
                tasks={kanbanItems}
                onCreate={createAgendaTask}
                onMove={updateItemStatus}
              />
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
      </main>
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
