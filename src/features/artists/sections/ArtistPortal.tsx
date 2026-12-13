import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Download, LogOut, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth";
import { PORTAL_MODULES, safeWebUrl } from "../lib/artist-program";
import { artistPortalQuery, downloadArtistPortalFile } from "../hooks/useArtistPortal";

const dateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("pt-BR", {
        dateStyle: "medium",
        timeStyle: value.includes("T") ? "short" : undefined,
        timeZone: "America/Sao_Paulo",
      })
    : "Não informado";
const money = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value || 0);

export function ArtistPortal() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery(artistPortalQuery(user?.id ?? ""));
  const [downloading, setDownloading] = useState("");
  const [downloadError, setDownloadError] = useState("");

  const leave = async () => {
    await signOut();
    await navigate({ to: "/login" });
  };

  if (isLoading) {
    return (
      <main className="mx-auto min-h-screen max-w-5xl p-6 text-muted-foreground">
        Carregando seu portal…
      </main>
    );
  }
  if (error || !data) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-6 text-foreground">
        <h1 className="text-2xl font-semibold">Seu portal ainda não está disponível</h1>
        <p className="text-muted-foreground">
          {error instanceof Error
            ? error.message
            : "Não foi possível carregar seus dados. Confira se sua conta está vinculada a um contrato ativo."}
        </p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => window.location.reload()}>
            Tentar novamente
          </Button>
          <Button variant="ghost" onClick={() => void leave()}>
            Sair
          </Button>
        </div>
      </main>
    );
  }

  const enabledModules = PORTAL_MODULES.filter((module) =>
    data.contract.modules.includes(module.key),
  );
  const avatar = safeWebUrl(data.profile.avatar_url || "");

  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              UNK Music
            </p>
            <h1 className="mt-1 text-2xl font-bold">Meu espaço de artista</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Olá{user?.email ? `, ${user.email}` : ""}.
            </p>
          </div>
          <Button variant="outline" onClick={() => void leave()}>
            <LogOut size={16} className="mr-2" /> Sair
          </Button>
        </header>

        <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-5">
          {avatar ? (
            <img
              src={avatar}
              alt={`Foto de ${data.profile.artist_name}`}
              className="h-20 w-20 rounded-full object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-2xl font-bold text-primary"
            >
              {data.profile.artist_name.slice(0, 1).toLocaleUpperCase("pt-BR")}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl font-semibold">{data.profile.artist_name}</h2>
            <p className="mt-1 text-muted-foreground">{data.profile.genre}</p>
            {data.profile.bio && (
              <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm">{data.profile.bio}</p>
            )}
          </div>
          <div className="rounded-xl border border-border px-4 py-3 text-sm">
            <p className="font-medium">
              Contrato {data.contract.status === "active" ? "ativo" : data.contract.status}
            </p>
            <p className="mt-1 text-muted-foreground">Desde {dateTime(data.contract.starts_on)}</p>
            {data.contract.ends_on && (
              <p className="text-muted-foreground">Até {dateTime(data.contract.ends_on)}</p>
            )}
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <article className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold">Resumo do contrato</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <dt className="text-muted-foreground">Valor total</dt>
              <dd className="text-right font-medium">{money(data.contract.total)}</dd>
              <dt className="text-muted-foreground">Valor pago</dt>
              <dd className="text-right font-medium">{money(data.contract.paid_amount)}</dd>
              <dt className="text-muted-foreground">Módulos liberados</dt>
              <dd className="text-right font-medium">{enabledModules.length}</dd>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {enabledModules.map((module) => (
                <span key={module.key} className="rounded-full bg-accent px-3 py-1 text-xs">
                  {module.label}
                </span>
              ))}
            </div>
          </article>
          <article className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold">Seus canais e links</h2>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              {[
                ["Instagram", data.profile.instagram_url],
                ["TikTok", data.profile.tiktok_url],
                ["YouTube", data.profile.youtube_url],
                ["Portfólio", data.profile.portfolio_url],
              ].map(([label, raw]) => {
                const href = safeWebUrl(raw || "");
                return href ? (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary underline"
                  >
                    {label}
                  </a>
                ) : null;
              })}
              {!data.profile.instagram_url &&
                !data.profile.tiktok_url &&
                !data.profile.youtube_url &&
                !data.profile.portfolio_url && (
                  <span className="text-muted-foreground">Nenhum canal cadastrado.</span>
                )}
            </div>
          </article>
        </section>

        {data.dossier && (
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-primary" />
              <h2 className="text-lg font-semibold">Identidade & estratégia</h2>
            </div>
            {data.dossier.summary && (
              <p className="mt-3 whitespace-pre-wrap">{data.dossier.summary}</p>
            )}
            {data.dossier.positioning && (
              <p className="mt-3 text-sm">
                <strong>Posicionamento:</strong> {data.dossier.positioning}
              </p>
            )}
            {data.dossier.strategyNotes?.management && (
              <p className="mt-3 text-sm">
                <strong>Estratégia:</strong> {data.dossier.strategyNotes.management}
              </p>
            )}
            {data.dossier.contentPlan?.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {data.dossier.contentPlan.map((idea, index) => (
                  <article
                    key={`${idea.day}-${index}`}
                    className="rounded-lg border border-border p-3 text-sm"
                  >
                    <p className="font-medium">
                      {idea.day}: {idea.theme}
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {idea.format} · {idea.objective}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {data.posts.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Materiais para suas redes</h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {data.posts.map((post) => {
                const media = safeWebUrl(post.url_midia || "");
                const link = safeWebUrl(post.link || "");
                return (
                  <article key={post.id} className="rounded-xl border border-border bg-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold">{post.titulo}</h3>
                      <span className="rounded-full bg-accent px-3 py-1 text-xs">
                        {post.canal || "Conteúdo"} · {post.situacao || "Planejado"}
                      </span>
                    </div>
                    {post.descricao && (
                      <p className="mt-3 text-sm text-muted-foreground">{post.descricao}</p>
                    )}
                    {post.legenda && (
                      <p className="mt-3 whitespace-pre-wrap text-sm">{post.legenda}</p>
                    )}
                    {post.roteiro && (
                      <details className="mt-3 text-sm">
                        <summary className="cursor-pointer font-medium">Ver roteiro</summary>
                        <p className="mt-2 whitespace-pre-wrap">{post.roteiro}</p>
                      </details>
                    )}
                    {post.marcadores && (
                      <p className="mt-3 text-sm text-primary">{post.marcadores}</p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-3 text-sm">
                      {media && (
                        <a
                          href={media}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline"
                        >
                          Abrir material
                        </a>
                      )}
                      {link && (
                        <a
                          href={link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline"
                        >
                          Link relacionado
                        </a>
                      )}
                    </div>
                    {post.feedback_artista && (
                      <p className="mt-3 border-l-2 border-primary pl-3 text-sm">
                        Seu feedback: {post.feedback_artista}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {data.files.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Materiais aprovados</h2>
            {downloadError && (
              <p role="alert" className="text-sm text-destructive">
                {downloadError}
              </p>
            )}
            <div className="divide-y divide-border rounded-xl border border-border bg-card">
              {data.files.map((file) => (
                <div
                  key={file.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <p className="font-medium">{file.nome}</p>
                    <p className="text-xs text-muted-foreground">
                      {file.pasta || "Material"} · {dateTime(file.criado_em)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    disabled={downloading === file.id}
                    onClick={async () => {
                      setDownloading(file.id);
                      setDownloadError("");
                      try {
                        await downloadArtistPortalFile(file.id, file.nome);
                      } catch (fault) {
                        setDownloadError(
                          fault instanceof Error
                            ? fault.message
                            : "Não foi possível baixar o arquivo.",
                        );
                      } finally {
                        setDownloading("");
                      }
                    }}
                  >
                    <Download size={16} className="mr-2" />{" "}
                    {downloading === file.id ? "Baixando…" : "Baixar"}
                  </Button>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.milestones.length > 0 && (
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <Target size={18} className="text-primary" />
              <h2 className="text-lg font-semibold">Sua evolução</h2>
            </div>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2">
              {data.milestones.map((milestone) => (
                <li
                  key={milestone.id}
                  className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm"
                >
                  <span
                    aria-label={milestone.concluido ? "Concluído" : "Em andamento"}
                    className={`h-3 w-3 rounded-full ${milestone.concluido ? "bg-primary" : "bg-muted"}`}
                  />
                  <span>
                    <strong>Fase {milestone.fase}:</strong> {milestone.titulo}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {data.agenda.length > 0 && (
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <CalendarDays size={18} className="text-primary" />
              <h2 className="text-lg font-semibold">Próximos compromissos</h2>
            </div>
            <div className="mt-4 space-y-3">
              {data.agenda.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-wrap justify-between gap-2 border-b border-border pb-3 text-sm last:border-0"
                >
                  <div>
                    <h3 className="font-medium">{item.titulo}</h3>
                    {item.descricao && <p className="text-muted-foreground">{item.descricao}</p>}
                  </div>
                  <time className="text-muted-foreground">{dateTime(item.data)}</time>
                </article>
              ))}
            </div>
          </section>
        )}

        {!data.posts.length &&
          !data.files.length &&
          !data.dossier &&
          !data.agenda.length &&
          !data.milestones.length && (
            <section className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Seu espaço está ativo. Novos conteúdos, arquivos e atualizações aparecerão aqui quando
              forem publicados pela equipe UNK.
            </section>
          )}
      </div>
    </main>
  );
}
