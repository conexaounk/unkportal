import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Disc3,
  LayoutGrid,
  List,
  Search,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { artistsQuery } from "../hooks/useArtists";
import { journeySteps } from "../lib/journey";
import { ArtistAvatar } from "../components/ArtistAvatar";
import { StatusBadge } from "../components/StatusBadge";
import { NewIntakeForm } from "../components/NewIntakeForm";
import type { ArtistSummary } from "../lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function ArtistCard({ a }: { a: ArtistSummary }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
      <Link
        to="/admin/artistas/$intakeId"
        params={{ intakeId: a.id }}
        className="unk-liquid-tile flex items-center gap-3 rounded-2xl p-3 text-zinc-100 transition hover:border-white/25"
      >
        <ArtistAvatar name={a.artist_name} url={a.avatarUrl} />
        <span className="min-w-0 flex-1">
          <strong className="block truncate text-sm font-semibold text-white">
            {a.artist_name}
          </strong>
          <span className="block truncate text-xs text-zinc-400">{a.genre}</span>
        </span>
      </Link>
    </motion.div>
  );
}

export function ArtistsBoard() {
  const { data } = useSuspenseQuery(artistsQuery);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"geral" | "kanban">("geral");
  const [stageFilter, setStageFilter] = useState<number | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const list = useMemo(
    () =>
      data.filter(
        (a) =>
          a.status !== "revoked" &&
          `${a.artist_name} ${a.genre}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [data, query],
  );

  const recentArtists = useMemo(() => list.slice(0, 4), [list]);

  const filteredTableList = useMemo(
    () => (stageFilter === "all" ? list : list.filter((a) => a.stage === stageFilter)),
    [list, stageFilter],
  );

  const spotlightArtist = useMemo(
    () => list.find((a) => a.id === selectedId) ?? list[0] ?? null,
    [list, selectedId],
  );

  const spotlightStepLabel = spotlightArtist
    ? (journeySteps[spotlightArtist.stage] ?? `Etapa ${spotlightArtist.stage + 1}`)
    : "";

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-5 pb-24 text-zinc-100 sm:px-6 lg:px-8">
      {/* TOPBAR: Toggle estilo pílula à esquerda + Busca e botões à direita */}
      <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Visualização"
            className="unk-liquid-glass inline-flex items-center rounded-full p-1"
          >
            {(
              [
                ["geral", "Visão geral", List],
                ["kanban", "Kanban", LayoutGrid],
              ] as const
            ).map(([value, label, Icon]) => {
              const isActive = view === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setView(value)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition",
                    isActive
                      ? "bg-zinc-100 text-zinc-950 shadow-sm"
                      : "text-zinc-400 hover:text-white",
                  )}
                >
                  <Icon size={14} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
            {list.length} artista{list.length === 1 ? "" : "s"} na jornada
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="unk-liquid-input flex h-10 min-w-[210px] flex-1 items-center gap-2 rounded-full px-4 sm:w-64 sm:flex-none">
            <Search size={15} className="shrink-0 text-zinc-400" />
            <span className="sr-only">Buscar artista</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome ou gênero"
              className="w-full bg-transparent text-xs text-white placeholder:text-zinc-500 outline-none"
            />
          </label>

          <Button
            asChild
            className="h-10 rounded-full bg-zinc-100 px-4 text-xs font-bold text-zinc-950 shadow-sm hover:bg-white"
          >
            <Link to="/admin/artistas/novo">
              <UserPlus size={15} className="mr-1.5" />
              Cadastrar artista
            </Link>
          </Button>

          <NewIntakeForm />
        </div>
      </header>

      {!list.length ? (
        <div className="unk-liquid-glass flex min-h-[240px] flex-col items-center justify-center rounded-[28px] border border-dashed border-white/15 p-8 text-center">
          <Disc3 size={28} className="mb-2 text-zinc-400" />
          <strong className="text-sm font-semibold text-white">Nenhum artista encontrado</strong>
          <p className="mt-1 text-xs text-zinc-400">
            Gere um link de pré-cadastro ou cadastre um novo artista para começar.
          </p>
        </div>
      ) : view === "kanban" ? (
        /* MODO KANBAN */
        <div className="flex gap-3.5 overflow-x-auto pb-4">
          {journeySteps.map((step, i) => {
            const col = list.filter((a) => a.stage === i);
            return (
              <section
                key={step}
                className="unk-liquid-glass w-72 shrink-0 rounded-[24px] p-4"
                aria-label={step}
              >
                <div className="mb-3.5 flex items-center justify-between border-b border-white/10 pb-2.5">
                  <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-200">
                    {step}
                  </h2>
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] px-2 font-mono text-[10px] font-bold text-white">
                    {col.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {col.map((a) => (
                    <ArtistCard key={a.id} a={a} />
                  ))}
                  {col.length === 0 && (
                    <p className="rounded-xl border border-dashed border-white/10 py-6 text-center text-[11px] text-zinc-500">
                      Sem artistas nesta etapa
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* MODO VISÃO GERAL (IGUAL À REFERÊNCIA EM ESCURO + LIQUID GLASS) */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* COLUNA ESQUERDA (7/12): Artistas recentes em leque + Histórico/Jornada */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            {/* Seção superior: Artistas recentes (cards em leque sobrepostos) */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-extrabold tracking-tight text-white">
                  Artistas recentes
                </h2>
                <span className="text-xs text-zinc-400">
                  Clique em um card para visualizar ao lado
                </span>
              </div>

              <div className="flex items-stretch gap-3 overflow-x-auto pb-3 pt-2 lg:overflow-visible lg:pl-1">
                {recentArtists.map((artist, index) => {
                  const isSelected = spotlightArtist?.id === artist.id;
                  const tilts = [
                    "lg:-rotate-3 lg:translate-y-1",
                    "lg:-rotate-1 lg:-translate-y-0.5",
                    "lg:rotate-2 lg:-translate-y-1",
                    "lg:rotate-3 lg:translate-y-1",
                  ];
                  const stepName =
                    journeySteps[artist.stage] ?? `Etapa ${artist.stage + 1}`;

                  return (
                    <motion.div
                      key={artist.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "relative w-44 shrink-0 transition-all duration-200 sm:w-48 lg:w-[27%] lg:-ml-4 lg:first:ml-0 hover:z-30 hover:-translate-y-2 hover:rotate-0",
                        tilts[index % tilts.length],
                        isSelected && "z-20",
                      )}
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedId(artist.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(artist.id);
                          }
                        }}
                        className={cn(
                          "unk-liquid-glass flex h-60 w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[24px] p-3 text-left transition",
                          isSelected
                            ? "border-white/35 bg-white/[0.11] shadow-2xl"
                            : "hover:border-white/25",
                        )}
                      >
                        {/* Topo do mini-card */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <ArtistAvatar name={artist.artist_name} url={artist.avatarUrl} />
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-bold text-white">
                                {artist.artist_name}
                              </p>
                              <p className="truncate text-[10px] text-zinc-400">
                                {artist.genre || "Artista UNK"}
                              </p>
                            </div>
                          </div>

                          <Link
                            to="/admin/artistas/$intakeId"
                            params={{ intakeId: artist.id }}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Abrir dossiê de ${artist.artist_name}`}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 transition hover:bg-white"
                          >
                            <ArrowUpRight size={13} />
                          </Link>
                        </div>

                        {/* Área visual central */}
                        <div className="relative my-2 flex flex-1 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/60">
                          {artist.avatarUrl ? (
                            <img
                              src={artist.avatarUrl}
                              alt={artist.artist_name}
                              className="h-full w-full object-cover opacity-85"
                            />
                          ) : (
                            <Disc3 size={34} className="text-zinc-500" />
                          )}
                          <span className="absolute left-2 top-2 rounded-full border border-white/15 bg-zinc-950/75 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-zinc-200 backdrop-blur-md">
                            #{String(artist.stage + 1).padStart(2, "0")}
                          </span>
                        </div>

                        {/* Pílulas de rodapé */}
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-zinc-200">
                            {stepName}
                          </span>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.08] text-white">
                            <Sparkles size={12} />
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </section>

            {/* Seção inferior: Tabela de Histórico / Acompanhamento da Jornada */}
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold tracking-tight text-white">Jornada</h2>

                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setStageFilter("all")}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition",
                      stageFilter === "all"
                        ? "bg-white/[0.12] text-white"
                        : "text-zinc-400 hover:text-zinc-200",
                    )}
                  >
                    Todos
                  </button>
                  {journeySteps.slice(0, 3).map((step, idx) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => setStageFilter(idx)}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium transition",
                        stageFilter === idx
                          ? "bg-white/[0.12] text-white"
                          : "text-zinc-400 hover:text-zinc-200",
                      )}
                    >
                      {step}
                    </button>
                  ))}
                </div>
              </div>

              <div className="unk-liquid-glass overflow-hidden rounded-[26px]">
                {/* Cabeçalho da tabela */}
                <div className="hidden grid-cols-[1.4fr_1fr_1fr_auto] items-center gap-4 border-b border-white/10 px-5 py-3 text-[11px] font-semibold text-zinc-400 sm:grid">
                  <span>Artista</span>
                  <span>Fluxo de etapa</span>
                  <span>Status</span>
                  <span className="text-right">Acesso</span>
                </div>

                {/* Linhas */}
                <div className="divide-y divide-white/[0.06]">
                  {filteredTableList.map((artist) => {
                    const currentStep =
                      journeySteps[artist.stage] ?? `Etapa ${artist.stage + 1}`;
                    const nextStep = journeySteps[artist.stage + 1] ?? "Concluído";

                    return (
                      <div
                        key={artist.id}
                        onClick={() => setSelectedId(artist.id)}
                        className={cn(
                          "grid cursor-pointer grid-cols-1 items-center gap-3 px-5 py-3.5 transition hover:bg-white/[0.04] sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:gap-4",
                          spotlightArtist?.id === artist.id && "bg-white/[0.05]",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <ArtistAvatar name={artist.artist_name} url={artist.avatarUrl} />
                          <div className="min-w-0">
                            <strong className="block truncate text-sm font-semibold text-white">
                              {artist.artist_name}
                            </strong>
                            <span className="block truncate text-xs text-zinc-400">
                              {artist.genre || "Sem gênero"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-zinc-300">
                          <span className="truncate">{currentStep}</span>
                          <ArrowRight size={13} className="shrink-0 text-emerald-400" />
                          <span className="truncate text-zinc-400">{nextStep}</span>
                        </div>

                        <div>
                          <StatusBadge stage={artist.stage} />
                        </div>

                        <div className="flex justify-end">
                          <Link
                            to="/admin/artistas/$intakeId"
                            params={{ intakeId: artist.id }}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex h-8 items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-3 text-xs font-semibold text-zinc-100 transition hover:bg-white/[0.12]"
                          >
                            <span>Abrir</span>
                            <ArrowUpRight size={13} />
                          </Link>
                        </div>
                      </div>
                    );
                  })}

                  {filteredTableList.length === 0 && (
                    <div className="p-8 text-center text-xs text-zinc-400">
                      Nenhum artista nesta etapa.
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* COLUNA DIREITA (5/12): Card grande de destaque do artista selecionado */}
          <aside className="lg:col-span-5">
            {spotlightArtist && (
              <div className="unk-liquid-glass sticky top-5 flex min-h-[540px] flex-col justify-between overflow-hidden rounded-[30px] p-5 sm:p-6">
                {/* Imagem de fundo sutil */}
                {spotlightArtist.avatarUrl && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 opacity-25"
                    style={{
                      backgroundImage: `url(${spotlightArtist.avatarUrl})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                      maskImage:
                        "linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.9) 55%, rgba(0,0,0,0.2) 100%)",
                      WebkitMaskImage:
                        "linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.9) 55%, rgba(0,0,0,0.2) 100%)",
                    }}
                  />
                )}

                {/* Topo: Perfil do artista + botões circulares */}
                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <ArtistAvatar
                      name={spotlightArtist.artist_name}
                      url={spotlightArtist.avatarUrl}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <strong className="truncate text-sm font-bold text-white">
                          {spotlightArtist.artist_name}
                        </strong>
                        <BadgeCheck size={15} className="shrink-0 text-zinc-200" />
                      </div>
                      <span className="block truncate text-xs text-zinc-400">
                        {spotlightArtist.genre || "Artista UNK"}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col gap-2">
                    <Link
                      to="/admin/artistas/$intakeId"
                      params={{ intakeId: spotlightArtist.id }}
                      title="Abrir dossiê completo"
                      aria-label={`Abrir dossiê de ${spotlightArtist.artist_name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 shadow-md transition hover:scale-105 hover:bg-white"
                    >
                      <ArrowUpRight size={17} />
                    </Link>
                    <Link
                      to="/admin/artistas/novo"
                      title="Novo artista"
                      aria-label="Cadastrar novo artista"
                      className="unk-liquid-tile flex h-10 w-10 items-center justify-center rounded-full text-zinc-200 transition hover:scale-105"
                    >
                      <UserPlus size={16} />
                    </Link>
                  </div>
                </div>

                {/* Centro visual */}
                <div className="relative z-10 my-6 flex flex-1 items-center justify-center">
                  <div className="unk-liquid-tile flex h-56 w-56 items-center justify-center overflow-hidden rounded-[32px] border border-white/15 shadow-2xl sm:h-64 sm:w-64">
                    {spotlightArtist.avatarUrl ? (
                      <img
                        src={spotlightArtist.avatarUrl}
                        alt={spotlightArtist.artist_name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Disc3 size={72} className="text-zinc-500" />
                    )}
                  </div>
                </div>

                {/* Rodapé do destaque: Título grande + Pílulas de etapa + CTA */}
                <div className="relative z-10 space-y-4">
                  <div>
                    <h2 className="truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      {spotlightArtist.artist_name}
                    </h2>
                    <p className="mt-0.5 font-mono text-lg font-bold text-zinc-400">
                      #{String(spotlightArtist.stage + 1).padStart(2, "0")} ·{" "}
                      <span className="text-sm font-medium text-zinc-300">
                        {spotlightStepLabel}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="unk-liquid-tile inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white">
                        <Disc3 size={14} className="text-zinc-300" />
                        Etapa {spotlightArtist.stage + 1}/{journeySteps.length}
                      </span>
                      <StatusBadge stage={spotlightArtist.stage} className="h-10 px-4 text-xs" />
                    </div>

                    <Link
                      to="/admin/artistas/$intakeId"
                      params={{ intakeId: spotlightArtist.id }}
                      aria-label={`Ver dossiê de ${spotlightArtist.artist_name}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 shadow-lg transition hover:scale-105 hover:bg-white"
                    >
                      <ArrowUpRight size={18} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}