import { CalendarDays, Plus, X } from "lucide-react";
import { useRef, useState, type FocusEvent, type FormEvent } from "react";
import type { Tables } from "@/integrations/supabase/types";

type AgendaKanbanTask = Pick<
  Tables<"agenda_items">,
  "id" | "title" | "date" | "status" | "category"
>;

type BoardStatus = "todo" | "in_progress" | "completed";
type BoardColumn = { id: BoardStatus; label: string; color: string };

function formatTaskDueDate(value: string) {
  return new Date(value)
    .toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      timeZone: "America/Sao_Paulo",
    })
    .replace(".", "");
}

const boardColumns: BoardColumn[] = [
  { id: "todo", label: "A fazer", color: "bg-amber-300" },
  { id: "in_progress", label: "Em andamento", color: "bg-sky-300" },
  { id: "completed", label: "Concluído", color: "bg-emerald-300" },
];

function taskStatus(status: string): BoardStatus {
  const normalized = status.trim().toLowerCase();
  if (["completed", "complete", "done", "concluído", "concluido"].includes(normalized)) {
    return "completed";
  }
  if (["in_progress", "in progress", "doing", "em andamento"].includes(normalized)) {
    return "in_progress";
  }
  return "todo";
}

function TaskComposer({
  column,
  onCreate,
}: {
  column: BoardColumn;
  onCreate: (title: string, status: BoardStatus) => Promise<boolean>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  function open() {
    setIsOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function close() {
    setTitle("");
    setIsOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    if (await onCreate(trimmedTitle, column.id)) setTitle("");
    inputRef.current?.focus();
  }

  function handleBlur(event: FocusEvent<HTMLFormElement>) {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) {
      return;
    }
    if (!title.trim()) setIsOpen(false);
  }

  if (!isOpen) {
    return (
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Adicionar tarefa em ${column.label}`}
        onClick={open}
        className="flex h-9 w-full items-center justify-start gap-2 rounded-xl px-2.5 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100"
      >
        <Plus className="h-4 w-4" />
        Adicionar tarefa
      </button>
    );
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      onBlur={handleBlur}
      className="rounded-xl border border-white/10 bg-black/20 p-2"
    >
      <input
        ref={inputRef}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            close();
          }
        }}
        aria-label={`Título da nova tarefa em ${column.label}`}
        placeholder="Título da tarefa"
        className="h-9 w-full rounded-lg border border-white/10 bg-white/[0.04] px-2.5 text-xs text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-white/25"
      />
      <div className="mt-2 flex items-center gap-1.5">
        <button
          type="submit"
          disabled={!title.trim()}
          className="h-8 rounded-lg bg-white px-3 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-40"
        >
          Adicionar
        </button>
        <button
          type="button"
          aria-label="Fechar"
          onClick={close}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/[0.08] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
        <span className="ml-auto hidden text-[10px] text-zinc-500 sm:inline">
          Enter para adicionar
        </span>
      </div>
    </form>
  );
}

function KanbanColumn({
  column,
  tasks,
  allTasks,
  onCreate,
  onMove,
}: {
  column: BoardColumn;
  tasks: AgendaKanbanTask[];
  allTasks: AgendaKanbanTask[];
  onCreate: (title: string, status: BoardStatus) => Promise<boolean>;
  onMove: (task: AgendaKanbanTask, status: BoardStatus) => Promise<boolean>;
}) {
  return (
    <section
      aria-label={`${column.label}, ${tasks.length} tarefas`}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const task = allTasks.find((item) => item.id === event.dataTransfer.getData("text/plain"));
        if (task) void onMove(task, column.id);
      }}
      className="flex min-h-[190px] w-[min(84vw,300px)] shrink-0 snap-start flex-col rounded-2xl border border-white/[0.08] bg-white/[0.025] p-2.5 sm:min-w-0 sm:w-auto"
    >
      <header className="mb-2 flex min-h-9 items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${column.color}`} />
          <h3 className="text-xs font-semibold text-zinc-100">{column.label}</h3>
        </div>
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/[0.06] px-1.5 font-mono text-[10px] tabular-nums text-zinc-400">
          {tasks.length}
        </span>
      </header>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-0.5 pb-2">
        {tasks.map((task) => (
          <article
            key={task.id}
            draggable
            onDragStart={(event) => event.dataTransfer.setData("text/plain", task.id)}
            className="cursor-grab select-none rounded-xl border border-white/[0.08] bg-[#111113] p-3 text-left transition-[border-color,background,box-shadow] duration-150 hover:border-white/20 hover:shadow-lg active:cursor-grabbing"
          >
            <div className="flex items-center gap-2 text-[9px] font-medium uppercase tracking-wide text-zinc-500">
              <span>
                {task.category === "commitment" || task.category === "meeting"
                  ? "Compromisso"
                  : "Tarefa"}
              </span>
              <span className="ml-auto inline-flex items-center gap-1 normal-case tracking-normal text-zinc-400">
                <CalendarDays className="h-3 w-3" />
                {formatTaskDueDate(task.date)}
              </span>
            </div>
            <h4
              className={`mt-1.5 line-clamp-2 text-xs font-medium leading-5 ${taskStatus(task.status) === "completed" ? "text-zinc-400" : "text-zinc-100"}`}
            >
              {task.title}
            </h4>
            <label className="mt-2.5 flex min-h-7 items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[10px] text-zinc-500">
              Mover para
              <select
                aria-label={`Status de ${task.title}`}
                value={taskStatus(task.status)}
                onChange={(event) => void onMove(task, event.target.value as BoardStatus)}
                className="max-w-[130px] rounded-lg border border-white/10 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-200 outline-none focus:border-white/25"
              >
                {boardColumns.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </article>
        ))}
        {tasks.length === 0 && (
          <p className="grid min-h-16 place-items-center rounded-xl border border-dashed border-white/[0.08] px-2 text-center text-[10px] text-zinc-500">
            Solte tarefas aqui
          </p>
        )}
      </div>
      <TaskComposer column={column} onCreate={onCreate} />
    </section>
  );
}

export function AgendaKanbanBoard({
  tasks,
  onCreate,
  onMove,
}: {
  tasks: AgendaKanbanTask[];
  onCreate: (title: string, status: BoardStatus) => Promise<boolean>;
  onMove: (task: AgendaKanbanTask, status: BoardStatus) => Promise<boolean>;
}) {
  return (
    <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible sm:snap-none">
      {boardColumns.map((column) => (
        <KanbanColumn
          key={column.id}
          column={column}
          tasks={tasks.filter((task) => taskStatus(task.status) === column.id)}
          allTasks={tasks}
          onCreate={onCreate}
          onMove={onMove}
        />
      ))}
    </div>
  );
}
