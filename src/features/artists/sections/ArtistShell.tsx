import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  BriefcaseBusiness,
  Check,
  CircleUserRound,
  Copy,
  Ellipsis,
  ExternalLink,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { MorphingTabs, type MorphingTabsItem } from "@/components/motion/morphing-tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { artistsQuery } from "../hooks/useArtists";
import { dossierQuery } from "../hooks/useDossier";
import { safeWebUrl } from "../lib/artist-program";
import { intakeStatusLabels } from "../lib/types";
import { ArtistAvatar } from "../components/ArtistAvatar";
import { StatusBadge } from "../components/StatusBadge";
import { JourneyStepper } from "../components/JourneyStepper";

const navigationGroups = [
  {
    id: "profile",
    label: "Perfil",
    icon: <CircleUserRound size={17} aria-hidden="true" />,
    sections: [
      { to: "/admin/artistas/$intakeId", label: "Resumo" },
      { to: "/admin/artistas/$intakeId/respostas", label: "Respostas" },
      { to: "/admin/artistas/$intakeId/cadastro", label: "Editar cadastro" },
    ],
  },
  {
    id: "evolution",
    label: "Evolução",
    icon: <Sparkles size={17} aria-hidden="true" />,
    sections: [
      { to: "/admin/artistas/$intakeId/proposta", label: "Proposta" },
      { to: "/admin/artistas/$intakeId/dossie", label: "Dossiê" },
      { to: "/admin/artistas/$intakeId/crescimento", label: "Crescimento & contrato" },
    ],
  },
  {
    id: "operation",
    label: "Operação",
    icon: <BriefcaseBusiness size={17} aria-hidden="true" />,
    sections: [
      { to: "/admin/artistas/$intakeId/studio", label: "Creative Studio" },
      { to: "/admin/artistas/$intakeId/conteudo", label: "Conteúdo" },
      { to: "/admin/artistas/$intakeId/entregas", label: "Entregas" },
      { to: "/admin/artistas/$intakeId/contrato", label: "Contrato & acesso" },
      { to: "/admin/artistas/$intakeId/workspace", label: "Espaço de trabalho" },
    ],
  },
] as const;

function routeForArtist(to: string, intakeId: string) {
  return to.replace("$intakeId", encodeURIComponent(intakeId));
}

const actionButtonClass =
  "grid size-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[.045] text-zinc-300 transition duration-200 hover:-translate-y-0.5 hover:border-lime-300/40 hover:bg-lime-300/10 hover:text-lime-200 active:translate-y-0 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#121416]";

export function ArtistShell({ intakeId }: { intakeId: string }) {
  const { data } = useSuspenseQuery(artistsQuery);
  const artist = data.find((a) => a.id === intakeId);
  const dossier = useQuery({
    ...dossierQuery(intakeId, artist?.artist_name ?? ""),
    enabled: Boolean(artist),
  });
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [copiedLink, setCopiedLink] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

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
  const avatarUrl = safeWebUrl(artist.avatarUrl ?? "");
  const activeGroup =
    navigationGroups.find((group) =>
      group.sections.some((section) => location.pathname === routeForArtist(section.to, intakeId)),
    ) ?? navigationGroups[0];
  const activeSection = activeGroup.sections.find(
    (section) => location.pathname === routeForArtist(section.to, intakeId),
  );
  const activeLabel = activeSection?.label ?? activeGroup.sections[0].label;
  const statusLabel = intakeStatusLabels[artist.status] ?? artist.status.replaceAll("_", " ");

  const tabItems: MorphingTabsItem[] = navigationGroups.map((group) => ({
    id: group.id,
    label: group.label,
    icon: group.icon,
    content: (
      <div className="flex min-h-[76px] items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-[9px] font-semibold uppercase tracking-[0.19em] text-zinc-500">
            Seção atual
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-zinc-100 sm:text-base">
            {group.id === activeGroup.id ? activeLabel : group.sections[0].label}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Abrir seções de ${group.label}`}
              title={`Seções de ${group.label}`}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[.04] text-zinc-300 transition hover:border-lime-300/40 hover:bg-lime-300/10 hover:text-lime-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300"
            >
              <Ellipsis size={19} aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="min-w-56 border-white/10 bg-[#191b1d] p-1.5 text-zinc-200 shadow-2xl shadow-black/40"
          >
            <DropdownMenuLabel className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[.15em] text-zinc-500">
              {group.label}
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-white/[.08]" />
            {group.sections.map((section) => {
              const isCurrent = location.pathname === routeForArtist(section.to, intakeId);
              return (
                <DropdownMenuItem
                  key={section.to}
                  asChild
                  className={`min-h-10 cursor-pointer gap-2.5 rounded-lg px-2.5 text-xs outline-none focus:bg-white/[.06] focus:text-white ${isCurrent ? "bg-lime-300/10 font-semibold text-lime-200 focus:bg-lime-300/15" : "text-zinc-300"}`}
                >
                  <Link
                    to={section.to}
                    params={{ intakeId }}
                    aria-current={isCurrent ? "page" : undefined}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-1.5 shrink-0 rounded-full ${isCurrent ? "bg-lime-300 shadow-[0_0_9px_rgba(190,242,100,.75)]" : "bg-zinc-600"}`}
                    />
                    <span className="min-w-0 flex-1 truncate">{section.label}</span>
                    {isCurrent && <Check size={14} aria-hidden="true" />}
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ),
  }));

  async function copyProfileLink() {
    const profileUrl = `${window.location.origin}${routeForArtist(
      "/admin/artistas/$intakeId",
      intakeId,
    )}`;
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch (error) {
      console.error("Não foi possível copiar o link do perfil:", error);
    }
  }

  async function refreshProfile() {
    setRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: artistsQuery.queryKey }),
        dossier.refetch(),
      ]);
    } catch (error) {
      console.error("Não foi possível atualizar todas as informações do perfil:", error);
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="min-h-full space-y-5 bg-[#0b0c0f] p-4 text-slate-100 sm:p-6">
      <Link
        to="/admin/artistas"
        className="inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-zinc-500 transition-colors hover:text-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300"
      >
        <span aria-hidden="true">←</span> Todos os artistas
      </Link>

      <header className="relative isolate overflow-hidden rounded-[26px] border border-white/[.08] bg-[#121416] shadow-[0_24px_80px_-48px_rgba(0,0,0,.9)]">
        {coverUrl && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-[.12]"
            style={{ backgroundImage: `url(${coverUrl})` }}
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-28 size-80 rounded-full bg-lime-300/[.07] blur-3xl"
        />
        <div className="relative flex min-w-0 items-center gap-4 p-4 sm:gap-6 sm:p-6 lg:p-7">
          <div className="shrink-0 rounded-full p-1 ring-1 ring-lime-300/30 shadow-[0_0_32px_-14px_rgba(190,242,100,.38)] sm:p-1.5">
            <ArtistAvatar name={artist.artist_name} url={avatarUrl ?? null} size={76} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="min-w-0 max-w-full truncate text-xl font-semibold tracking-[-.04em] text-white sm:text-3xl lg:text-4xl">
                {artist.artist_name}
              </h1>
              <StatusBadge
                stage={artist.stage}
                className="h-6 shrink-0 border-lime-300/20 bg-lime-300/[.08] px-2.5 text-[9px] text-lime-100"
              />
            </div>
            <p className="mt-1.5 truncate text-xs text-zinc-400 sm:mt-2 sm:text-sm">
              {artist.genre || "Artista UNK"}
              <span className="mx-2 text-zinc-700" aria-hidden="true">
                ·
              </span>
              {statusLabel}
            </p>
            <p className="mt-1.5 hidden font-mono text-[9px] tracking-wide text-zinc-600 sm:block">
              ID {artist.id}
            </p>
            <div className="mt-3 flex items-center gap-2 sm:mt-4">
              <button
                type="button"
                className={actionButtonClass}
                onClick={copyProfileLink}
                aria-label={copiedLink ? "Link do perfil copiado" : "Copiar link do perfil"}
                title={copiedLink ? "Link copiado" : "Copiar link do perfil"}
              >
                {copiedLink ? <Check size={16} /> : <Copy size={16} />}
              </button>
              <button
                type="button"
                className={actionButtonClass}
                onClick={() => void refreshProfile()}
                disabled={refreshing}
                aria-label="Atualizar informações do perfil"
                title="Atualizar informações"
              >
                <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
              </button>
              {avatarUrl && (
                <a
                  href={avatarUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={actionButtonClass}
                  aria-label="Abrir fotografia de perfil"
                  title="Abrir fotografia de perfil"
                >
                  <ExternalLink size={16} />
                </a>
              )}
              <span className="sr-only" aria-live="polite">
                {copiedLink ? "Link do perfil copiado." : ""}
              </span>
            </div>
          </div>
        </div>
      </header>

      <JourneyStepper stage={artist.stage} />

      <section aria-label="Navegação do perfil" className="min-w-0">
        <MorphingTabs
          items={tabItems}
          value={activeGroup.id}
          onValueChange={(id) => {
            const group = navigationGroups.find((candidate) => candidate.id === id);
            const firstSection = group?.sections[0];
            if (group && firstSection && group.id !== activeGroup.id) {
              void navigate({ to: firstSection.to, params: { intakeId } });
            }
          }}
          ariaLabel="Áreas do perfil do artista"
          labels={{ label: "Áreas do perfil" }}
          className="w-full"
          classNames={{
            root: "rounded-[22px] border border-white/[.08] bg-[#111315] text-zinc-100",
            rail: "gap-1 sm:gap-3",
            tab: "px-1.5 sm:px-3",
            activeTab: "text-[#c8f477]",
            label: "text-[11px] sm:text-sm",
            content:
              "mx-2 mb-2 min-h-[76px] rounded-2xl border border-white/[.07] bg-[#17191b] text-zinc-100 shadow-[0_8px_28px_-24px_rgba(0,0,0,.9)]",
          }}
        />
      </section>

      <main className="min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
