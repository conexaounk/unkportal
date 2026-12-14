import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { studioCommentsQuery, studioSignedUrl, useStudioActions } from "../hooks/useStudio";
import { approvalLabel, studioSize, type StudioFile } from "../lib/studio";

export function StudioFileDialog({
  intakeId,
  file,
  onClose,
}: {
  intakeId: string;
  file: StudioFile;
  onClose: () => void;
}) {
  const comments = useQuery(studioCommentsQuery(intakeId, file.id));
  const preview = useQuery({
    queryKey: ["artist", intakeId, "studio-url", file.id, file.storage_path],
    enabled: typeof window !== "undefined",
    queryFn: () => studioSignedUrl(file),
    gcTime: 0,
    staleTime: 240_000,
  });
  useEffect(() => {
    const url = preview.data;
    if (!url?.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(url);
  }, [preview.data]);
  const { addComment } = useStudioActions(intakeId);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !addComment.isPending) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto text-foreground">
        <DialogTitle className="break-words pr-5 tracking-normal">{file.name}</DialogTitle>
        <DialogDescription>
          {file.folder} · Versão {file.version} · {studioSize(file.size)} ·{" "}
          {approvalLabel(file.approval)}
        </DialogDescription>
        <div className="flex min-h-36 items-center justify-center rounded-md bg-muted p-3">
          {preview.isPending ? (
            <Loader2 className="animate-spin" aria-label="Carregando arquivo" />
          ) : preview.data ? (
            file.type.startsWith("image/") && file.type !== "image/svg+xml" ? (
              <img src={preview.data} alt={file.name} className="max-h-80 w-full object-contain" />
            ) : file.type.startsWith("audio/") ? (
              <audio controls src={preview.data} className="w-full" />
            ) : file.type.startsWith("video/") ? (
              <video controls src={preview.data} className="max-h-80 w-full" />
            ) : (
              <FileText size={48} className="text-muted-foreground" />
            )
          ) : (
            <p role="alert" className="text-sm text-destructive">
              {preview.error?.message}
            </p>
          )}
        </div>
        {preview.data && (
          <Button asChild variant="outline" className="justify-self-start">
            <a href={preview.data} target="_blank" rel="noopener noreferrer">
              <Download size={16} className="mr-2" /> Abrir / baixar arquivo
            </a>
          </Button>
        )}
        <section className="border-t border-border pt-4">
          <h3 className="mb-3 font-semibold">Comentários</h3>
          {comments.isPending && (
            <p className="text-sm text-muted-foreground">Carregando comentários…</p>
          )}
          {comments.error && (
            <div role="alert">
              <p className="text-sm text-destructive">{comments.error.message}</p>
              <Button variant="ghost" onClick={() => void comments.refetch()}>
                Tentar novamente
              </Button>
            </div>
          )}
          {comments.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum comentário neste material.</p>
          )}
          <ol className="max-h-64 space-y-4 overflow-y-auto py-3">
            {comments.data?.map((comment) => (
              <li key={comment.id} className="border-l-2 border-primary pl-3">
                <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <strong>{comment.author_name}</strong>
                  <time className="text-xs text-muted-foreground" dateTime={comment.created_at}>
                    {new Date(comment.created_at).toLocaleString("pt-BR")}
                  </time>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{comment.body}</p>
              </li>
            ))}
          </ol>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              setError("");
              try {
                await addComment.mutateAsync({ fileId: file.id, body });
                setBody("");
              } catch (fault) {
                setError(fault instanceof Error ? fault.message : "Não foi possível comentar.");
              }
            }}
            className="space-y-3"
          >
            <label htmlFor="studio-comment" className="text-sm font-medium">
              Novo comentário
            </label>
            <Textarea
              id="studio-comment"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              required
              disabled={addComment.isPending}
            />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button disabled={addComment.isPending || !body.trim()}>
              <Send size={16} className="mr-2" />
              {addComment.isPending ? "Enviando…" : "Comentar"}
            </Button>
          </form>
        </section>
      </DialogContent>
    </Dialog>
  );
}
