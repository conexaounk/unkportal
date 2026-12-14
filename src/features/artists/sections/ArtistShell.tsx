import { Link, Outlet } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Eye, FileText, FolderOpen, PenLine, Sparkles } from "lucide-react";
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

const circleButton =
  "grid size-11 place-items-center rounded-full border border-white/10 bg-white/[.06] text-slate-200 transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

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

      <header className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-[#15161a] shadow-2xl shadow-black/30">
        <div className="relative h-28 sm:h-36">
          {coverUrl && (
            <img
              src={coverUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-50"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-white/[.06] via-transparent to-[#15161a]" />
        </div>
        <div className="-mt-12 flex flex-col items-center gap-4 px-5 pb-6 text-center sm:-mt-14">
          <div className="rounded-full ring-4 ring-[#15161a]">
            <ArtistAvatar name={artist.artist_name} url={artist.avatarUrl} size={96} />
          </div>
          <div className="min-w-0 max-w-full">
            <h1 className="truncate text-3xl font-semibold tracking-tight text-white">
              {artist.artist_name}
            </h1>
            <p className="mt-1 text-sm text-slate-400">{artist.genre}</p>
            <StatusBadge
              stage={artist.stage}
              className="mt-3 border-white/15 bg-white/[.06] text-slate-100"
            />
          </div>
          <nav aria-label="Ações rápidas" className="flex items-center gap-3">
            <Link
              to="/admin/artistas/$intakeId/dossie"
              params={{ intakeId }}
              search={{ tab: "preview" }}
              className={circleButton}
              aria-label="Prévia do artista"
              title="Prévia do artista"
            >
              <Eye size={18} />
            </Link>
            <Link
              to="/admin/artistas/$intakeId/proposta"
              params={{ intakeId }}
              className={circleButton}
              aria-label="Proposta"
              title="Proposta"
            >
              <FileText size={18} />
            </Link>
            <Link
              to="/admin/artistas/$intakeId/studio"
              params={{ intakeId }}
              className={circleButton}
              aria-label="Creative Studio"
              title="Creative Studio"
            >
              <Sparkles size={18} />
            </Link>
            <Link
              to="/admin/artistas/$intakeId/entregas"
              params={{ intakeId }}
              className={circleButton}
              aria-label="Entregas"
              title="Entregas"
            >
              <FolderOpen size={18} />
            </Link>
            <Link
              to="/admin/artistas/$intakeId/cadastro"
              params={{ intakeId }}
              className={circleButton}
              aria-label="Editar respostas"
              title="Editar respostas"
            >
              <PenLine size={18} />
            </Link>
          </nav>
        </div>
      </header>

      <JourneyStepper stage={artist.stage} />

      <nav
        aria-label="Seções do artista"
        className="flex gap-1 overflow-x-auto border-b border-white/10"
      >
        {sections.map((s) => (
          <Link
            key={s.to}
            to={s.to}
            params={{ intakeId }}
            activeOptions={{ exact: true }}
            className="-mb-px shrink-0 border-b-2 border-transparent px-4 py-3 text-sm text-slate-400 transition-colors hover:text-white"
            activeProps={{ className: "!border-primary !text-white font-medium" }}
          >
            {s.label}
          </Link>
        ))}
      </nav>

      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
