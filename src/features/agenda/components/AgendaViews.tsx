import type { Tables } from "@/integrations/supabase/types";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  ListTodo,
  MapPin,
  Plus,
  StickyNote,
} from "lucide-react";
import {
  BOARD_COLUMNS,
  dateKey,
  displayStatus,
  normalizeBoardStatus,
  WEEKDAYS,
  type CalendarEntry,
  type ItemKind,
  type View,
} from "../lib/model";

type AgendaRecord = Tables<"agenda_items">;

export function AgendaViews({
  view,
  currentMonth,
  selectedDay,
  monthDays,
  entries,
  selectedDayEntries,
  kanbanItems,
  notes,
  onChangeMonth,
  onSelectDay,
  onToday,
  onCreateDialog,
  onUpdateStatus,
  onEditNote,
}: {
  view: View;
  currentMonth: Date;
  selectedDay: Date;
  monthDays: Date[];
  entries: CalendarEntry[];
  selectedDayEntries: CalendarEntry[];
  kanbanItems: AgendaRecord[];
  notes: AgendaRecord[];
  onChangeMonth: (direction: number) => void;
  onSelectDay: (day: Date) => void;
  onToday: () => void;
  onCreateDialog: (kind: ItemKind) => void;
  onUpdateStatus: (item: AgendaRecord, status: string) => void;
  onEditNote: (item: AgendaRecord) => void;
}) {
  return (
    <>
      {view === "calendar" && (
        <div className="agenda-calendar-layout">
          <section className="agenda-panel agenda-calendar-panel">
            <div className="agenda-calendar-toolbar">
              <div className="agenda-month-nav">
                <button aria-label="Mês anterior" onClick={() => onChangeMonth(-1)}>
                  <ChevronLeft size={18} />
                </button>
                <h2>
                  {currentMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
                </h2>
                <button aria-label="Próximo mês" onClick={() => onChangeMonth(1)}>
                  <ChevronRight size={18} />
                </button>
              </div>
              <button className="agenda-today" onClick={onToday}>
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
                    onClick={() => onSelectDay(day)}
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
                onClick={() => onCreateDialog("commitment")}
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
                <button onClick={() => onCreateDialog("commitment")}>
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
                  if (item) void onUpdateStatus(item, column.id);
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
                        onDragStart={(event) => event.dataTransfer.setData("text/plain", item.id)}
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
                            onChange={(event) => void onUpdateStatus(item, event.target.value)}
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
            <button className="agenda-secondary" onClick={() => onCreateDialog("note")}>
              <Plus size={16} /> Nova anotação
            </button>
          </div>
          {notes.length ? (
            <div className="agenda-notes-grid">
              {notes.map((note) => (
                <button className="agenda-note-card" key={note.id} onClick={() => onEditNote(note)}>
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
              <button onClick={() => onCreateDialog("note")}>
                <Plus size={15} /> Criar primeira anotação
              </button>
            </div>
          )}
        </section>
      )}
    </>
  );
}
