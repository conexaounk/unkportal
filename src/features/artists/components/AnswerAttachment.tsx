import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signedLogoUrl, type Attachment } from "../hooks/useAnswers";
import { safeWebUrl } from "../lib/artist-program";

export function AnswerAttachment({ attachment }: { attachment: Attachment }) {
  const file = useQuery({
    queryKey: ["intake-file", attachment.path, attachment.url],
    enabled: typeof window !== "undefined",
    queryFn: async () =>
      attachment.url
        ? (safeWebUrl(attachment.url) ?? null)
        : attachment.path
          ? signedLogoUrl(attachment.path)
          : null,
    gcTime: 0,
    staleTime: 240000,
    refetchInterval: 240000,
  });
  useEffect(() => {
    const url = file.data;
    if (!url?.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(url);
  }, [file.data]);
  const image =
    /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(attachment.name) ||
    /\.(png|jpe?g|webp|gif)(\?|$)/i.test(attachment.path ?? "");
  return (
    <article className="min-w-0 rounded-lg border border-border bg-card p-3">
      {image && file.data && (
        <a href={file.data} target="_blank" rel="noopener noreferrer">
          <img
            src={file.data}
            alt={attachment.name}
            className="mb-3 h-40 w-full rounded-md bg-muted object-contain"
          />
        </a>
      )}
      <p className="break-words text-sm font-medium">{attachment.name}</p>
      {file.isError ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          Arquivo indisponível.{" "}
          <Button variant="link" size="sm" onClick={() => void file.refetch()}>
            Tentar novamente
          </Button>
        </p>
      ) : file.data ? (
        <Button asChild variant="outline" size="sm" className="mt-3">
          <a href={file.data} target="_blank" rel="noopener noreferrer" download={attachment.name}>
            <FileDown size={14} className="mr-2" />
            Abrir / baixar
          </a>
        </Button>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          {file.isPending ? "Carregando arquivo…" : "Sem arquivo disponível"}
        </p>
      )}
    </article>
  );
}
