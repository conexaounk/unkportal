import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Save, Sparkles } from "lucide-react";
import { ZodError } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  contentForm,
  contentChannels,
  contentStages,
  type ContentPost,
  type ContentInput,
} from "../lib/content";
import { useContentActions } from "../hooks/useContent";
import { generateArtistContentIdea } from "../lib/contentIdeas.functions";

export function ContentEditor({
  intakeId,
  previous,
  onClose,
  onSaved,
}: {
  intakeId: string;
  previous?: ContentPost;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() => contentForm(previous));
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const { save } = useContentActions(intakeId);
  const generateIdea = useServerFn(generateArtistContentIdea);
  const set = <K extends keyof ContentInput>(key: K, value: ContentInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-2xl overflow-y-auto text-foreground">
        <DialogTitle className="tracking-normal">
          {previous ? "Editar conteúdo" : "Novo conteúdo"}
        </DialogTitle>
        <DialogDescription>
          {previous?.title ?? "Planejamento editorial do artista"}
        </DialogDescription>
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setError("");
            try {
              await save.mutateAsync({ input: form, ...(previous ? { previous } : {}) });
              onSaved();
            } catch (fault) {
              setError(
                fault instanceof ZodError
                  ? (fault.issues[0]?.message ?? "Confira os campos.")
                  : fault instanceof Error
                    ? fault.message
                    : "Não foi possível salvar.",
              );
            }
          }}
        >
          <fieldset disabled={save.isPending} className="space-y-4">
            <Button
              type="button"
              variant="outline"
              disabled={generating || save.isPending}
              onClick={async () => {
                setError("");
                setGenerating(true);
                try {
                  const { idea } = await generateIdea({ data: { intakeId } });
                  setForm((current) => ({
                    ...current,
                    title: idea.title,
                    description: idea.description,
                    channel: "instagram",
                    status: "idea",
                    caption: idea.caption,
                    script: idea.script,
                    hashtags: idea.hashtags,
                    portalVisible: false,
                  }));
                } catch (fault) {
                  setError(
                    fault instanceof Error ? fault.message : "Não foi possível gerar a ideia.",
                  );
                } finally {
                  setGenerating(false);
                }
              }}
            >
              <Sparkles size={16} className="mr-2" />
              {generating ? "Gerando ideia…" : "Gerar ideia com IA"}
            </Button>
            <label className="block space-y-2 text-sm">
              Título
              <Input
                value={form.title}
                required
                onChange={(event) => set("title", event.target.value)}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 text-sm">
                <span>Canal</span>
                <Select
                  value={form.channel}
                  onValueChange={(value) => {
                    const channel = contentChannels.find((item) => item === value);
                    if (channel) set("channel", channel);
                  }}
                >
                  <SelectTrigger aria-label="Canal">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {contentChannels.map((channel) => (
                      <SelectItem key={channel} value={channel}>
                        {channel === "instagram"
                          ? "Instagram"
                          : channel === "tiktok"
                            ? "TikTok"
                            : "YouTube"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 text-sm">
                <span>Etapa</span>
                <Select
                  value={form.status}
                  onValueChange={(value) => {
                    const stage = contentStages.find((item) => item.value === value);
                    if (stage) set("status", stage.value);
                  }}
                >
                  <SelectTrigger aria-label="Etapa">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {contentStages.map((stage) => (
                      <SelectItem key={stage.value} value={stage.value}>
                        {stage.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <label className="block space-y-2 text-sm">
              Data e hora (Brasília)
              <Input
                type="datetime-local"
                value={form.scheduledFor}
                required={form.status === "scheduled"}
                onChange={(event) => set("scheduledFor", event.target.value)}
              />
            </label>
            <label className="block space-y-2 text-sm">
              Tema / objetivo
              <Textarea
                value={form.description}
                onChange={(event) => set("description", event.target.value)}
              />
            </label>
            <label className="block space-y-2 text-sm">
              Roteiro
              <Textarea
                value={form.script}
                className="min-h-28"
                onChange={(event) => set("script", event.target.value)}
              />
            </label>
            <label className="block space-y-2 text-sm">
              Legenda
              <Textarea
                value={form.caption}
                className="min-h-28"
                onChange={(event) => set("caption", event.target.value)}
              />
            </label>
            <label className="block space-y-2 text-sm">
              Hashtags
              <Input
                value={form.hashtags}
                onChange={(event) => set("hashtags", event.target.value)}
              />
            </label>
            <label className="block space-y-2 text-sm">
              Link do material criativo
              <Input
                type="url"
                value={form.mediaUrl}
                onChange={(event) => set("mediaUrl", event.target.value)}
              />
            </label>
            <label className="block space-y-2 text-sm">
              Link de referência / publicação
              <Input
                type="url"
                value={form.link}
                onChange={(event) => set("link", event.target.value)}
              />
            </label>
            <label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm">
              <Checkbox
                checked={form.portalVisible}
                onCheckedChange={(checked) => set("portalVisible", checked === true)}
              />
              <span>
                <span className="block font-medium">Mostrar no portal do artista</span>
                <span className="mt-1 block text-muted-foreground">
                  O conteúdo salvo ficará visível na área autenticada do artista enquanto esta opção
                  estiver ativa.
                </span>
              </span>
            </label>
            {previous?.artist_feedback && (
              <section className="border-l-2 border-primary pl-3">
                <h3 className="text-sm font-semibold">Feedback do artista</h3>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                  {previous.artist_feedback}
                </p>
              </section>
            )}
            {previous?.approved_at && (
              <p className="text-xs text-muted-foreground">
                Aprovação registrada em{" "}
                {new Date(previous.approved_at).toLocaleString("pt-BR", {
                  timeZone: "America/Sao_Paulo",
                })}
              </p>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={save.isPending} onClick={onClose}>
              Cancelar
            </Button>
            <Button disabled={save.isPending}>
              <Save size={16} className="mr-2" />
              {save.isPending ? "Salvando…" : "Salvar conteúdo"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
