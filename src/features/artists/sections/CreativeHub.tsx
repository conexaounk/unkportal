import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ArrowUp, FolderPlus, MessageCircle, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { artistsQuery } from "../hooks/useArtists";
import { artistWorkerRequest } from "../lib/workerApi";

type ProjectType = "estrategia" | "redes_sociais" | "artes" | "escopo" | "outro";
type CreativeProject = {
  id: string;
  intake_id: string;
  artist_name: string;
  title: string;
  project_type: ProjectType;
  context: string;
  created_at: string;
  updated_at: string;
  last_message: string | null;
};
type CreativeMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};
type ProjectMessagesResponse = {
  project: {
    id: string;
    intake_id: string;
    artist_name: string;
    genre: string;
    title: string;
    project_type: ProjectType;
    context: string;
  };
  messages: CreativeMessage[];
  artist_context: { artist_name: string; genre: string; answers: Record<string, unknown> };
};
const typeLabels: Record<ProjectType, string> = {
  estrategia: "Estratégia de marketing",
  redes_sociais: "Redes sociais / semana",
  artes: "Projeto de arte / identidade visual",
  escopo: "Escopo de serviço",
  outro: "Outro projeto criativo",
};
const types = Object.keys(typeLabels) as ProjectType[];

export function CreativeHub() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState("");
  const [artistId, setArtistId] = useState("");
  const [title, setTitle] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>("estrategia");
  const [projectContext, setProjectContext] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  const artistQuery = useQuery(artistsQuery);
  const projectQuery = useQuery({
    queryKey: ["creative-projects"],
    queryFn: () => artistWorkerRequest<{ projects: CreativeProject[] }>("/api/creative-projects"),
  });
  const projects = projectQuery.data?.projects ?? [];
  const selectedProject = projects.find((item) => item.id === selectedId) ?? null;
  const messagesQuery = useQuery({
    queryKey: ["creative-project-messages", selectedId],
    queryFn: () =>
      artistWorkerRequest<ProjectMessagesResponse>(
        `/api/creative-projects/${encodeURIComponent(selectedId)}/messages`,
      ),
    enabled: Boolean(selectedId),
  });
  const messageMutation = useMutation({
    mutationFn: (message: string) =>
      artistWorkerRequest<{ message: CreativeMessage }>(
        `/api/creative-projects/${encodeURIComponent(selectedId)}/messages`,
        { method: "POST", body: JSON.stringify({ message }) },
      ),
    onSuccess: async () => {
      setDraft("");
      setError("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["creative-project-messages", selectedId] }),
        queryClient.invalidateQueries({ queryKey: ["creative-projects"] }),
      ]);
    },
    onError: async (reason) => {
      setError(reason instanceof Error ? reason.message : "Não foi possível enviar a mensagem.");
      await queryClient.invalidateQueries({ queryKey: ["creative-project-messages", selectedId] });
    },
  });
  const createMutation = useMutation({
    mutationFn: () =>
      artistWorkerRequest<{ id: string }>("/api/creative-projects", {
        method: "POST",
        body: JSON.stringify({
          intake_id: artistId,
          title,
          project_type: projectType,
          context: projectContext,
        }),
      }),
    onSuccess: async ({ id }) => {
      setTitle("");
      setProjectContext("");
      setError("");
      setSelectedId(id);
      await queryClient.invalidateQueries({ queryKey: ["creative-projects"] });
    },
    onError: (reason) =>
      setError(reason instanceof Error ? reason.message : "Não foi possível criar o projeto."),
  });

  useEffect(() => {
    if (!selectedId && projects.length) setSelectedId(projects[0]!.id);
    if (selectedId && !projects.some((item) => item.id === selectedId))
      setSelectedId(projects[0]?.id ?? "");
  }, [projects, selectedId]);
  useEffect(() => {
    if (!artistId && artistQuery.data?.length) setArtistId(artistQuery.data[0]!.id);
  }, [artistId, artistQuery.data]);

  const messages = messagesQuery.data?.messages ?? [];
  const artist = useMemo(
    () => artistQuery.data?.find((item) => item.id === artistId),
    [artistId, artistQuery.data],
  );
  const submitMessage = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !selectedId || messageMutation.isPending) return;
    setError("");
    messageMutation.mutate(text);
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#070709] px-4 py-5 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-violet-300">
              UNK · CREATIVE WORKSPACE
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Central de criação
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-zinc-400">
              Converse com o Hermes, desenvolva ideias aos poucos e mantenha projetos separados por
              artista. Cada conversa fica salva para você retomar quando quiser.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-3 text-xs text-zinc-400">
            <span className="font-medium text-zinc-200">Você conduz.</span> O Hermes propõe; nada é
            publicado ou enviado ao artista automaticamente.
          </div>
        </header>

        <div className="grid min-h-[70vh] gap-4 xl:grid-cols-[350px_minmax(0,1fr)]">
          <aside className="space-y-4">
            <section className="rounded-2xl border border-white/10 bg-[#101014] p-4">
              <div className="mb-4 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-400/10 text-violet-200">
                  <FolderPlus size={17} />
                </span>
                <div>
                  <h2 className="text-sm font-semibold">Começar projeto</h2>
                  <p className="text-xs text-zinc-500">Escolha o artista e dê contexto</p>
                </div>
              </div>
              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  setError("");
                  createMutation.mutate();
                }}
              >
                <label className="block space-y-1.5 text-xs text-zinc-400">
                  Artista
                  <select
                    className="h-10 w-full rounded-lg border border-white/10 bg-[#0a0a0d] px-3 text-sm text-zinc-100 outline-none focus:border-violet-400/50"
                    value={artistId}
                    onChange={(event) => setArtistId(event.target.value)}
                    required
                    disabled={artistQuery.isLoading || !artistQuery.data?.length}
                  >
                    {artistQuery.isLoading ? (
                      <option value="">Carregando artistas…</option>
                    ) : !artistQuery.data?.length ? (
                      <option value="">Nenhum artista disponível</option>
                    ) : (
                      artistQuery.data.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.artist_name}
                        </option>
                      ))
                    )}
                  </select>
                </label>
                {artist && (
                  <p className="-mt-1 text-[11px] text-zinc-500">
                    {artist.genre || "Gênero não informado"}
                  </p>
                )}
                <label className="block space-y-1.5 text-xs text-zinc-400">
                  Tipo de projeto
                  <select
                    className="h-10 w-full rounded-lg border border-white/10 bg-[#0a0a0d] px-3 text-sm text-zinc-100 outline-none focus:border-violet-400/50"
                    value={projectType}
                    onChange={(event) => setProjectType(event.target.value as ProjectType)}
                  >
                    {types.map((type) => (
                      <option key={type} value={type}>
                        {typeLabels[type]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5 text-xs text-zinc-400">
                  Nome do projeto
                  <Input
                    required
                    minLength={2}
                    maxLength={140}
                    placeholder="Ex.: lançamento do próximo single"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    className="border-white/10 bg-[#0a0a0d] text-zinc-100 placeholder:text-zinc-600"
                  />
                </label>
                <label className="block space-y-1.5 text-xs text-zinc-400">
                  Momento e contexto inicial <span className="text-zinc-600">(opcional)</span>
                  <Textarea
                    maxLength={5000}
                    placeholder="O que está acontecendo com o artista? Qual é o objetivo, prazo, referências ou desafio?"
                    value={projectContext}
                    onChange={(event) => setProjectContext(event.target.value)}
                    className="min-h-24 resize-y border-white/10 bg-[#0a0a0d] text-sm text-zinc-100 placeholder:text-zinc-600"
                  />
                </label>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || !artistId}
                  className="w-full bg-violet-200 text-zinc-950 hover:bg-violet-100"
                >
                  <Plus size={16} className="mr-2" />
                  {createMutation.isPending ? "Criando…" : "Criar projeto"}
                </Button>
              </form>
            </section>

            <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101014]">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold">Seus projetos</h2>
                  <p className="text-xs text-zinc-500">Conversas por artista e objetivo</p>
                </div>
                <span className="rounded-full bg-white/[0.06] px-2 py-1 text-xs text-zinc-400">
                  {projects.length}
                </span>
              </div>
              <div className="max-h-[42vh] space-y-1 overflow-y-auto p-2">
                {projectQuery.isLoading ? (
                  <p className="p-3 text-sm text-zinc-500">Carregando projetos…</p>
                ) : projectQuery.error ? (
                  <p role="alert" className="p-3 text-sm text-rose-300">
                    {projectQuery.error instanceof Error
                      ? projectQuery.error.message
                      : "Falha ao carregar projetos."}
                  </p>
                ) : !projects.length ? (
                  <div className="p-4 text-center">
                    <MessageCircle className="mx-auto text-zinc-600" size={22} />
                    <p className="mt-2 text-sm text-zinc-400">Seus projetos aparecerão aqui.</p>
                    <p className="mt-1 text-xs text-zinc-600">
                      Crie um para iniciar uma conversa longa com contexto próprio.
                    </p>
                  </div>
                ) : (
                  projects.map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(project.id);
                        setError("");
                      }}
                      className={`w-full rounded-xl border px-3 py-3 text-left transition ${selectedId === project.id ? "border-violet-300/25 bg-violet-300/[0.09]" : "border-transparent hover:bg-white/[0.04]"}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="line-clamp-1 text-sm font-medium text-zinc-100">
                          {project.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-zinc-400">
                          {typeLabels[project.project_type]}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-violet-200/75">{project.artist_name}</p>
                      <p className="mt-2 line-clamp-2 text-xs leading-5 text-zinc-500">
                        {project.last_message || project.context || "Conversa ainda não iniciada"}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </section>
          </aside>

          <section className="flex min-h-[70vh] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#101014]">
            {selectedProject ? (
              <>
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
                  <div className="min-w-0">
                    <p className="text-xs text-violet-200">
                      {messagesQuery.data?.project.artist_name ?? selectedProject.artist_name} ·{" "}
                      {typeLabels[selectedProject.project_type]}
                    </p>
                    <h2 className="mt-1 truncate text-lg font-semibold">{selectedProject.title}</h2>
                    {selectedProject.context && (
                      <p className="mt-1 line-clamp-2 max-w-3xl text-xs text-zinc-500">
                        Contexto: {selectedProject.context}
                      </p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-zinc-400">
                    <Sparkles size={13} className="text-violet-200" /> Hermes · conversa contínua
                  </span>
                </header>
                <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
                  {messagesQuery.isLoading ? (
                    <p className="py-6 text-center text-sm text-zinc-500">Carregando conversa…</p>
                  ) : messagesQuery.error ? (
                    <p role="alert" className="py-6 text-center text-sm text-rose-300">
                      {messagesQuery.error instanceof Error
                        ? messagesQuery.error.message
                        : "Não foi possível abrir a conversa."}
                    </p>
                  ) : messages.length === 0 ? (
                    <div className="mx-auto mt-12 max-w-xl text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-300/[0.08] text-violet-200">
                        <Sparkles size={20} />
                      </div>
                      <h3 className="mt-4 text-lg font-medium">Vamos pensar juntos</h3>
                      <p className="mt-2 text-sm leading-6 text-zinc-500">
                        Conte o que está acontecendo com {selectedProject.artist_name}, o momento do
                        projeto, suas ideias e dúvidas. O Hermes vai conversar com você, fazer
                        perguntas e ajudar a construir a solução em etapas.
                      </p>
                      <div className="mt-5 flex flex-wrap justify-center gap-2">
                        {[
                          "Quero te explicar o momento atual do artista",
                          "Vamos planejar o conteúdo desta semana",
                          "Preciso pensar um conceito visual para um lançamento",
                        ].map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => setDraft(prompt)}
                            className="rounded-full border border-white/10 px-3 py-2 text-xs text-zinc-400 hover:border-violet-300/30 hover:text-zinc-200"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((message) => (
                      <article
                        key={message.id}
                        className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[82%] ${message.role === "user" ? "rounded-br-md bg-violet-200 text-zinc-950" : "rounded-bl-md border border-white/[0.08] bg-white/[0.035] text-zinc-200"}`}
                        >
                          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider opacity-60">
                            {message.role === "user" ? "Você" : "Hermes · parceira criativa"}
                          </p>
                          <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                          <time className="mt-2 block text-right text-[10px] opacity-45">
                            {new Date(message.created_at).toLocaleString("pt-BR", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </time>
                        </div>
                      </article>
                    ))
                  )}
                  {messageMutation.isPending && (
                    <div className="flex justify-start">
                      <div className="rounded-2xl rounded-bl-md border border-white/[0.08] bg-white/[0.035] px-4 py-3 text-sm text-zinc-400">
                        Hermes está pensando…
                      </div>
                    </div>
                  )}
                </div>
                <div className="border-t border-white/[0.07] p-4 sm:p-5">
                  {error && (
                    <p role="alert" className="mb-3 text-sm text-rose-300">
                      {error}
                    </p>
                  )}
                  <form
                    onSubmit={submitMessage}
                    className="flex items-end gap-2 rounded-2xl border border-white/10 bg-[#0a0a0d] p-2 focus-within:border-violet-300/30"
                  >
                    <Textarea
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      maxLength={8000}
                      placeholder="Escreva seu contexto, ideia, dúvida ou ajuste…"
                      className="max-h-48 min-h-12 resize-y border-0 bg-transparent text-sm text-zinc-100 shadow-none focus-visible:ring-0"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      aria-label="Enviar mensagem"
                      disabled={!draft.trim() || messageMutation.isPending}
                      className="mb-0.5 shrink-0 rounded-xl bg-violet-200 text-zinc-950 hover:bg-violet-100"
                    >
                      <ArrowUp size={18} />
                    </Button>
                  </form>
                  <p className="mt-2 text-center text-[10px] text-zinc-600">
                    A conversa e as ideias ficam salvas neste projeto. Revise todo material antes de
                    publicar ou compartilhar.
                  </p>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-zinc-500">
                  <MessageCircle size={23} />
                </div>
                <h2 className="mt-4 text-lg font-medium">Seu espaço de criação</h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
                  Crie um projeto para cada lançamento, campanha, semana de redes sociais, escopo ou
                  direção de arte. Cada projeto tem seu próprio histórico e contexto.
                </p>
                <div className="mt-5 flex items-center gap-2 text-xs text-zinc-600">
                  <FolderPlus size={14} /> Os projetos ficam associados ao artista selecionado.
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
