import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, LayoutList, ListFilter, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { contentQuery, useContentActions } from "../hooks/useContent";
import { contentChannels, contentStages, filterContent, type ContentPost } from "../lib/content";
import { ContentEditor } from "../components/ContentEditor";
import { ContentItem } from "../components/ContentItem";
import { ContentCalendar } from "../components/ContentCalendar";

export function ContentSection({ intakeId }: { intakeId: string }) {
  const { data } = useSuspenseQuery(contentQuery(intakeId));
  const { remove } = useContentActions(intakeId);
  const [editor, setEditor] = useState<{ previous?: ContentPost } | null>(null);
  const [deleting, setDeleting] = useState<ContentPost | null>(null);
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState("all");
  const [stage, setStage] = useState("all");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const posts = filterContent(
    data,
    search,
    channel === "all" ? "" : channel,
    stage === "all" ? "" : stage,
  );
  const edit = (post: ContentPost) => {
    setMessage("");
    setEditor({ previous: post });
  };
  const confirm = (post: ContentPost) => {
    setError("");
    setDeleting(post);
  };
  return (
    <section className="space-y-5 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-xl font-semibold">Conteúdo</h2>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span>{data.length} conteúdos</span>
            <span>{data.filter((post) => post.status === "review").length} em revisão</span>
            <span>{data.filter((post) => post.status === "published").length} publicados</span>
          </div>
        </div>
        <Button
          onClick={() => {
            setMessage("");
            setEditor({});
          }}
        >
          <Plus size={16} className="mr-2" />
          Novo conteúdo
        </Button>
      </header>
      {message && (
        <p role="status" className="border-l-2 border-primary pl-3 text-sm">
          {message}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-0 flex-1 basis-44">
          <Search size={16} className="absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            aria-label="Buscar conteúdos"
            placeholder="Buscar conteúdos"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-36">
          <Select value={channel} onValueChange={setChannel}>
            <SelectTrigger aria-label="Filtrar canal">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os canais</SelectItem>
              {contentChannels.map((value) => (
                <SelectItem key={value} value={value}>
                  {value === "instagram" ? "Instagram" : value === "tiktok" ? "TikTok" : "YouTube"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-40">
          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger aria-label="Filtrar etapa">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as etapas</SelectItem>
              {contentStages.map((value) => (
                <SelectItem key={value.value} value={value.value}>
                  {value.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Tabs defaultValue="list">
        <TabsList className="max-w-full">
          <TabsTrigger value="list">
            <LayoutList size={16} className="mr-2" />
            Lista
          </TabsTrigger>
          <TabsTrigger value="board">
            <ListFilter size={16} className="mr-2" />
            Etapas
          </TabsTrigger>
          <TabsTrigger value="calendar">
            <CalendarDays size={16} className="mr-2" />
            Calendário
          </TabsTrigger>
        </TabsList>
        <TabsContent value="list" className="pt-3">
          {posts.length > 0 ? (
            <div className="grid gap-3 xl:grid-cols-2">
              {posts.map((post) => (
                <ContentItem
                  key={post.id}
                  post={post}
                  onEdit={() => edit(post)}
                  onDelete={() => confirm(post)}
                />
              ))}
            </div>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 border-y border-dashed border-border py-8">
              <CalendarDays size={32} className="text-muted-foreground" />
              <h3 className="font-medium">
                {data.length ? "Nenhum conteúdo encontrado" : "Nenhum conteúdo planejado"}
              </h3>
              {data.length ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setChannel("all");
                    setStage("all");
                  }}
                >
                  Limpar filtros
                </Button>
              ) : (
                <Button variant="outline" onClick={() => setEditor({})}>
                  <Plus size={16} className="mr-2" />
                  Primeiro conteúdo
                </Button>
              )}
            </div>
          )}
        </TabsContent>
        <TabsContent value="board" className="pt-3">
          <div className="flex gap-4 overflow-x-auto pb-4">
            {contentStages
              .filter((value) => stage === "all" || stage === value.value)
              .map((value) => {
                const items = posts.filter((post) => post.status === value.value);
                return (
                  <section key={value.value} className="w-64 shrink-0">
                    <h3 className="mb-3 flex items-center justify-between border-b border-border pb-2 text-sm font-semibold">
                      {value.label}
                      <span className="text-muted-foreground">{items.length}</span>
                    </h3>
                    <div className="space-y-3">
                      {items.map((post) => (
                        <ContentItem
                          key={post.id}
                          post={post}
                          onEdit={() => edit(post)}
                          onDelete={() => confirm(post)}
                        />
                      ))}
                      {items.length === 0 && (
                        <p className="py-8 text-center text-xs text-muted-foreground">
                          Nenhum conteúdo
                        </p>
                      )}
                    </div>
                  </section>
                );
              })}
          </div>
        </TabsContent>
        <TabsContent value="calendar" className="pt-3">
          <ContentCalendar posts={posts} onEdit={edit} onDelete={confirm} />
        </TabsContent>
      </Tabs>
      {editor && (
        <ContentEditor
          key={editor.previous?.id ?? "new"}
          intakeId={intakeId}
          {...editor}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setMessage("Conteúdo salvo no planejamento do artista.");
          }}
        />
      )}
      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setDeleting(null);
        }}
      >
        <DialogContent className="w-[calc(100%_-_2rem)] text-foreground">
          <DialogTitle className="tracking-normal">Excluir conteúdo?</DialogTitle>
          <DialogDescription className="break-words">{deleting?.title}</DialogDescription>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={remove.isPending} onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={async () => {
                if (!deleting) return;
                setError("");
                try {
                  await remove.mutateAsync(deleting);
                  setDeleting(null);
                  setMessage("Conteúdo excluído do planejamento.");
                } catch (fault) {
                  setError(fault instanceof Error ? fault.message : "Não foi possível excluir.");
                }
              }}
            >
              {remove.isPending ? "Excluindo…" : "Excluir"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
