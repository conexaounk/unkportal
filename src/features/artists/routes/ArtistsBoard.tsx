import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { LayoutGrid, List, Search } from "lucide-react";
import { artistsQuery } from "../hooks/useArtists";
import { journeySteps } from "../lib/journey";
import { ArtistAvatar } from "../components/ArtistAvatar";
import { StatusBadge } from "../components/StatusBadge";
import { NewIntakeForm } from "../components/NewIntakeForm";
import type { ArtistSummary } from "../lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { UserPlus } from "lucide-react";

function ArtistCard({ a }: { a: ArtistSummary }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
      <Link
        to="/admin/artistas/$intakeId"
        params={{ intakeId: a.id }}
        className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 text-card-foreground transition hover:border-primary/60"
      >
        <ArtistAvatar name={a.artist_name} url={a.avatarUrl} />
        <span className="min-w-0 flex-1">
          <strong className="block truncate text-sm">{a.artist_name}</strong>
          <span className="block truncate text-xs text-muted-foreground">{a.genre}</span>
        </span>
      </Link>
    </motion.div>
  );
}

export function ArtistsBoard() {
  const { data } = useSuspenseQuery(artistsQuery);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"kanban" | "lista">("kanban");
  const list = useMemo(
    () =>
      data.filter(
        (a) =>
          a.status !== "revoked" &&
          `${a.artist_name} ${a.genre}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [data, query],
  );

  return (
    <div className="space-y-5 p-4 text-foreground sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Gestão</p>
          <h1 className="text-2xl font-semibold">Artistas</h1>
          <p className="text-sm text-muted-foreground">{list.length} artista(s) na jornada</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/admin/artistas/novo">
              <UserPlus size={16} className="mr-2" />
              Cadastrar artista
            </Link>
          </Button>
          <NewIntakeForm />
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex flex-1 items-center gap-2 rounded-full border border-input bg-card px-3 py-2">
          <Search size={16} className="text-muted-foreground" />
          <span className="sr-only">Buscar artista</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome ou gênero"
            className="w-full bg-transparent text-sm text-foreground outline-none"
          />
        </label>
        <div
          role="group"
          aria-label="Visualização"
          className="flex rounded-full border border-border p-1"
        >
          {(
            [
              ["kanban", LayoutGrid],
              ["lista", List],
            ] as const
          ).map(([v, Icon]) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "flex items-center gap-1 rounded-full px-3 py-1 text-xs capitalize",
                view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              <Icon size={14} /> {v}
            </button>
          ))}
        </div>
      </div>
      {!list.length && (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Nenhum artista encontrado. Gere um link de pré-cadastro para começar.
        </p>
      )}
      {view === "kanban" ? (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {journeySteps.map((step, i) => {
            const col = list.filter((a) => a.stage === i);
            return (
              <section
                key={step}
                className="w-64 shrink-0 rounded-2xl bg-muted/50 p-3"
                aria-label={step}
              >
                <h2 className="mb-3 flex justify-between text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {step}
                  <span>{col.length}</span>
                </h2>
                <div className="space-y-2">
                  {col.map((a) => (
                    <ArtistCard key={a.id} a={a} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <ul className="space-y-2">
          {list.map((a) => (
            <li key={a.id} className="flex items-center gap-3">
              <div className="flex-1">
                <ArtistCard a={a} />
              </div>
              <StatusBadge stage={a.stage} className="hidden sm:inline-flex" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
