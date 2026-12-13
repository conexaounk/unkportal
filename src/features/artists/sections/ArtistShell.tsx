import { Link, Outlet } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Eye } from "lucide-react";
import { artistsQuery } from "../hooks/useArtists";
import { dossierQuery } from "../hooks/useDossier";
import { safeWebUrl } from "../lib/artist-program";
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
  const dossier = useQuery({
    ...dossierQuery(intakeId, artist?.artist_name ?? ""),
    enabled: Boolean(artist),
  });
  if (!artist)
    return (
      <div className="p-6 text-foreground">
        <p role="alert">Artista não encontrado.</p>
        <Link to="/admin/artistas" className="text-primary underline">
          Voltar para artistas
        </Link>
      </div>
    );
  const coverUrl = safeWebUrl(dossier.data?.document.coverUrl ?? "");

  return (
    <div className="min-h-full space-y-5 bg-[#0b0c0f] p-4 text-slate-100 sm:p-6">
      <Link
        to="/admin/artistas"
        className="inline-flex items-center gap-1 text-sm text-slate-400 transition-colors hover:text-white"
      >
        <ArrowLeft size={16} /> Todos os artistas
      </Link>
      <header className="relative isolate flex min-h-40 flex-wrap items-center gap-4 overflow-hidden rounded-2xl border border-white/10 bg-[#15161a] p-5 shadow-2xl shadow-black/20">
        {coverUrl && (
          <img
            src={coverUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-center opacity-45"
          />
        )}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,9,12,.96)_0%,rgba(10,11,15,.78)_46%,rgba(10,11,15,.88)_100%)]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-white/[.08] via-transparent to-black/40" />
        <ArtistAvatar name={artist.artist_name} url={artist.avatarUrl} size={64} />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Perfil do artista
          </p>
          <h1 className="truncate text-2xl font-semibold text-white">{artist.artist_name}</h1>
          <p className="text-sm text-slate-300">{artist.genre}</p>
          <StatusBadge
            stage={artist.stage}
            className="mt-2 border-white/20 bg-black/30 text-slate-100"
          />
        </div>
        <Link
          to="/admin/artistas/$intakeId/dossie"
          params={{ intakeId }}
          search={{ tab: "preview" }}
          className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-black/25 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10"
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
              className="shrink-0 rounded-lg px-3 py-2 text-sm text-slate-400 transition-colors hover:bg-white/[.06] hover:text-white"
              activeProps={{ className: "bg-white/10 !text-white font-medium" }}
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
