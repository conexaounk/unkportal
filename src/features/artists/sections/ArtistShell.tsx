import { Link, Outlet } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Eye } from "lucide-react";
import { artistsQuery } from "../hooks/useArtists";
import { ArtistAvatar } from "../components/ArtistAvatar";
import { StatusBadge } from "../components/StatusBadge";
import { JourneyStepper } from "../components/JourneyStepper";

const sections = [
  { to: "/admin/artistas/$intakeId", label: "Resumo" },
  { to: "/admin/artistas/$intakeId/respostas", label: "Respostas" },
  { to: "/admin/artistas/$intakeId/proposta", label: "Proposta" },
  { to: "/admin/artistas/$intakeId/dossie", label: "Dossiê" },
  { to: "/admin/artistas/$intakeId/studio", label: "Creative Studio" },
  { to: "/admin/artistas/$intakeId/conteudo", label: "Conteúdo" },
  { to: "/admin/artistas/$intakeId/entregas", label: "Entregas" },
  { to: "/admin/artistas/$intakeId/contrato", label: "Contrato & acesso" },
  { to: "/admin/artistas/$intakeId/crescimento", label: "Crescimento & contrato" },
  { to: "/admin/artistas/$intakeId/workspace", label: "Espaço de trabalho" },
  { to: "/admin/artistas/$intakeId/cadastro", label: "Editar respostas" },
] as const;

export function ArtistShell({ intakeId }: { intakeId: string }) {
  const { data } = useSuspenseQuery(artistsQuery);
  const artist = data.find((a) => a.id === intakeId);
  if (!artist)
    return (
      <div className="p-6 text-foreground">
        <p role="alert">Artista não encontrado.</p>
        <Link to="/admin/artistas" className="text-primary underline">
          Voltar para artistas
        </Link>
      </div>
    );

  return (
    <div className="space-y-5 p-4 text-foreground sm:p-6">
      <Link
        to="/admin/artistas"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={16} /> Todos os artistas
      </Link>
      <header className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-gradient-to-br from-accent/60 to-card p-5">
        <ArtistAvatar name={artist.artist_name} url={artist.avatarUrl} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-semibold">{artist.artist_name}</h1>
          <p className="text-sm text-muted-foreground">{artist.genre}</p>
          <StatusBadge stage={artist.stage} className="mt-2" />
        </div>
        <Link
          to="/admin/artistas/$intakeId/dossie"
          params={{ intakeId }}
          search={{ tab: "preview" }}
          className="inline-flex items-center gap-2 rounded-full border border-primary px-4 py-2 text-sm"
        >
          <Eye size={16} /> Prévia do artista
        </Link>
      </header>
      <JourneyStepper stage={artist.stage} />
      <div className="flex flex-col gap-5 md:flex-row">
        <nav
          aria-label="Seções do artista"
          className="flex gap-1 overflow-x-auto md:sticky md:top-4 md:w-52 md:shrink-0 md:flex-col md:self-start"
        >
          {sections.map((s) => (
            <Link
              key={s.to}
              to={s.to}
              params={{ intakeId }}
              activeOptions={{ exact: true }}
              className="shrink-0 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              activeProps={{ className: "bg-accent !text-accent-foreground font-medium" }}
            >
              {s.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
