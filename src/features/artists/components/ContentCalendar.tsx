import { useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { contentDateInput, type ContentPost } from "../lib/content";
import { ContentItem } from "./ContentItem";

export function ContentCalendar({
  posts,
  onEdit,
  onDelete,
}: {
  posts: ContentPost[];
  onEdit: (post: ContentPost) => void;
  onDelete: (post: ContentPost) => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() =>
    contentDateInput(new Date().toISOString()).slice(0, 10),
  );
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month)),
    end: endOfWeek(endOfMonth(month)),
  });
  const byDay = new Map<string, ContentPost[]>();
  for (const post of posts) {
    const key = contentDateInput(post.scheduled_for).slice(0, 10);
    byDay.set(key, [...(byDay.get(key) ?? []), post]);
  }
  const selectedPosts = byDay.get(selected) ?? [];
  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold capitalize">
          {format(month, "MMMM yyyy", { locale: ptBR })}
        </h3>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            title="Mês anterior"
            aria-label="Mês anterior"
            onClick={() => setMonth((value) => addMonths(value, -1))}
          >
            <ChevronLeft size={18} />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setMonth(startOfMonth(new Date()));
              setSelected(contentDateInput(new Date().toISOString()).slice(0, 10));
            }}
          >
            Hoje
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="Próximo mês"
            aria-label="Próximo mês"
            onClick={() => setMonth((value) => addMonths(value, 1))}
          >
            <ChevronRight size={18} />
          </Button>
        </div>
      </header>
      <div className="grid grid-cols-7 overflow-hidden rounded-md border border-border">
        {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => (
          <div
            key={day}
            className="border-b border-border py-2 text-center text-xs text-muted-foreground"
          >
            {day}
          </div>
        ))}
        {days.map((day) => {
          const key = format(day, "yyyy-MM-dd");
          const items = byDay.get(key) ?? [];
          return (
            <Button
              key={key}
              variant="ghost"
              aria-label={`${format(day, "dd/MM/yyyy")}, ${items.length} conteúdos`}
              aria-pressed={selected === key}
              onClick={() => setSelected(key)}
              className={`h-20 min-w-0 flex-col items-start justify-start gap-1 overflow-hidden whitespace-normal rounded-none border-b border-r border-border p-1.5 sm:h-28 sm:p-2 ${selected === key ? "bg-accent text-accent-foreground" : !isSameMonth(day, month) ? "text-muted-foreground" : "text-foreground"}`}
            >
              <span className="text-xs">{format(day, "d")}</span>
              {items.length > 0 && (
                <>
                  <span className="text-xs text-primary sm:hidden">{items.length}</span>
                  <span className="hidden w-full truncate text-left text-xs sm:block">
                    {items[0]?.title}
                  </span>
                  {items.length > 1 && (
                    <span className="hidden text-xs text-muted-foreground sm:block">
                      +{items.length - 1}
                    </span>
                  )}
                </>
              )}
            </Button>
          );
        })}
      </div>
      <h4 className="text-sm font-medium">{selected.split("-").reverse().join("/")}</h4>
      {selectedPosts.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {selectedPosts.map((post) => (
            <ContentItem
              key={post.id}
              post={post}
              onEdit={() => onEdit(post)}
              onDelete={() => onDelete(post)}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Nenhum conteúdo nesta data.</p>
      )}
      {(byDay.get("")?.length ?? 0) > 0 && (
        <section className="border-t border-border pt-4">
          <h4 className="mb-3 text-sm font-medium">Sem data</h4>
          <div className="grid gap-3 lg:grid-cols-2">
            {byDay.get("")?.map((post) => (
              <ContentItem
                key={post.id}
                post={post}
                onEdit={() => onEdit(post)}
                onDelete={() => onDelete(post)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
