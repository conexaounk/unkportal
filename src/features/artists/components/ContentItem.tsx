import { CalendarDays, ExternalLink, MessageSquare, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { safeContentUrl, stageLabel, type ContentPost } from "../lib/content";

export function ContentItem({
  post,
  onEdit,
  onDelete,
}: {
  post: ContentPost;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const media = safeContentUrl(post.media_url);
  const link = safeContentUrl(post.link);
  return (
    <article className="min-w-0 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="uppercase text-muted-foreground">{post.channel ?? "Sem canal"}</span>
        <span className={post.portal_visible ? "text-primary" : "text-muted-foreground"}>
          {post.portal_visible ? "No portal do artista" : "Somente gestão"}
        </span>
        <span
          className={
            post.status === "published" || post.status === "approved"
              ? "text-chart-2"
              : "text-chart-3"
          }
        >
          {stageLabel(post.status)}
        </span>
      </div>
      <h3 className="mt-3 break-words font-semibold">{post.title}</h3>
      {post.description && (
        <p className="mt-2 line-clamp-2 break-words text-sm text-muted-foreground">
          {post.description}
        </p>
      )}
      <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
        <CalendarDays size={14} className="shrink-0" />
        {post.scheduled_for
          ? new Date(post.scheduled_for).toLocaleString("pt-BR", {
              timeZone: "America/Sao_Paulo",
              dateStyle: "short",
              timeStyle: "short",
            })
          : "Sem data"}
      </p>
      {post.artist_feedback && (
        <p className="mt-2 flex items-center gap-2 text-xs text-primary">
          <MessageSquare size={14} />
          Feedback do artista
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-3 text-xs">
        {media && (
          <a
            href={media}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary underline"
          >
            <ExternalLink size={12} />
            Material
          </a>
        )}
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary underline"
          >
            <ExternalLink size={12} />
            Referência / publicação
          </a>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
        <Button variant="outline" size="sm" onClick={onEdit}>
          <Pencil size={14} className="mr-2" />
          Abrir conteúdo
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Excluir conteúdo"
          aria-label={`Excluir ${post.title}`}
          onClick={onDelete}
        >
          <Trash2 size={16} />
        </Button>
      </div>
    </article>
  );
}
