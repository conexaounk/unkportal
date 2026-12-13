import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { artistWorkerRequest } from "../lib/workerApi";

type Snapshot = {
  id: string;
  measured_at: string;
  instagram_followers: number | null;
  instagram_reach: number | null;
  instagram_engagement: number | null;
  spotify_monthly_listeners: number | null;
  spotify_streams: number | null;
  youtube_subscribers: number | null;
  notes: string;
};
type GrowthData = {
  snapshots: Snapshot[];
  contract: null | {
    kind: string | null;
    status: string | null;
    starts_on: string | null;
    ends_on: string | null;
    modules: string | null;
    total: number | null;
    paid_amount: number | null;
  };
};
type MetricKey =
  | "instagram_followers"
  | "instagram_reach"
  | "instagram_engagement"
  | "spotify_monthly_listeners"
  | "spotify_streams"
  | "youtube_subscribers";
const metrics: { key: MetricKey; label: string; step?: string }[] = [
  { key: "instagram_followers", label: "Seguidores no Instagram" },
  { key: "instagram_reach", label: "Alcance no Instagram" },
  { key: "instagram_engagement", label: "Engajamento (%)", step: "0.1" },
  { key: "spotify_monthly_listeners", label: "Ouvintes mensais no Spotify" },
  { key: "spotify_streams", label: "Streams no Spotify" },
  { key: "youtube_subscribers", label: "Inscritos no YouTube" },
];
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const number = (value: number | null, percent = false) =>
  value === null
    ? "—"
    : `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(value)}${percent ? "%" : ""}`;

export function ArtistGrowthSection({ intakeId }: { intakeId: string }) {
  const queryClient = useQueryClient();
  const [measuredAt, setMeasuredAt] = useState(today);
  const [values, setValues] = useState<Record<MetricKey, string>>({
    instagram_followers: "",
    instagram_reach: "",
    instagram_engagement: "",
    spotify_monthly_listeners: "",
    spotify_streams: "",
    youtube_subscribers: "",
  });
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const query = useQuery({
    queryKey: ["artist-growth", intakeId],
    queryFn: () =>
      artistWorkerRequest<GrowthData>(
        `/api/artist-growth?intake_id=${encodeURIComponent(intakeId)}`,
      ),
  });
  const save = useMutation({
    mutationFn: () => {
      const parsed = Object.fromEntries(
        metrics.map(({ key }) => [key, values[key].trim() ? Number(values[key]) : null]),
      );
      if (Object.values(parsed).every((value) => value === null))
        throw new Error("Informe ao menos uma métrica.");
      if (
        Object.values(parsed).some(
          (value) => value !== null && (!Number.isFinite(value) || value < 0),
        )
      )
        throw new Error("Informe métricas numéricas iguais ou maiores que zero.");
      return artistWorkerRequest<{ saved: boolean }>("/api/artist-growth", {
        method: "POST",
        body: JSON.stringify({ intake_id: intakeId, measured_at: measuredAt, ...parsed, notes }),
      });
    },
    onSuccess: async () => {
      setError("");
      setValues({
        instagram_followers: "",
        instagram_reach: "",
        instagram_engagement: "",
        spotify_monthly_listeners: "",
        spotify_streams: "",
        youtube_subscribers: "",
      });
      setNotes("");
      await queryClient.invalidateQueries({ queryKey: ["artist-growth", intakeId] });
    },
    onError: (reason) =>
      setError(reason instanceof Error ? reason.message : "Não foi possível salvar as métricas."),
  });
  if (query.isLoading)
    return <p className="text-sm text-muted-foreground">Carregando acompanhamento…</p>;
  if (query.error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {query.error instanceof Error
          ? query.error.message
          : "Não foi possível carregar o acompanhamento."}
      </p>
    );
  const data = query.data;
  return (
    <div className="space-y-6">
      <header className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold">Crescimento & contrato</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Registre indicadores periodicamente para acompanhar a evolução do artista em relação ao
          trabalho contratado.
        </p>
      </header>
      <section className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-semibold">Contrato mais recente</h3>
        {data?.contract ? (
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <p>
              <span className="text-muted-foreground">Tipo: </span>
              {data.contract.kind ?? "—"}
            </p>
            <p>
              <span className="text-muted-foreground">Status: </span>
              {data.contract.status ?? "—"}
            </p>
            <p>
              <span className="text-muted-foreground">Vigência: </span>
              {data.contract.starts_on ?? "—"} – {data.contract.ends_on ?? "Em aberto"}
            </p>
            <p>
              <span className="text-muted-foreground">Valor total: </span>
              {data.contract.total == null
                ? "—"
                : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    data.contract.total,
                  )}
            </p>
            <p>
              <span className="text-muted-foreground">Valor pago: </span>
              {data.contract.paid_amount == null
                ? "—"
                : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    data.contract.paid_amount,
                  )}
            </p>
            <p className="sm:col-span-2 lg:col-span-3">
              <span className="text-muted-foreground">Módulos: </span>
              {data.contract.modules ?? "—"}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Ainda não há contrato registrado.</p>
        )}
      </section>
      <form
        className="space-y-4 rounded-xl border border-border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setError("");
          save.mutate();
        }}
      >
        <div>
          <h3 className="font-semibold">Novo registro de métricas</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Os números são informados manualmente e ficam associados ao contrato mais recente.
          </p>
        </div>
        <label className="block space-y-1 text-sm">
          Data de medição
          <Input
            type="date"
            required
            value={measuredAt}
            onChange={(event) => setMeasuredAt(event.target.value)}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map(({ key, label, step }) => (
            <label key={key} className="space-y-1 text-sm">
              {label}
              <Input
                type="number"
                min="0"
                step={step ?? "1"}
                value={values[key]}
                onChange={(event) =>
                  setValues((previous) => ({ ...previous, [key]: event.target.value }))
                }
              />
            </label>
          ))}
        </div>
        <label className="block space-y-1 text-sm">
          Observações
          <Textarea
            maxLength={1200}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={save.isPending}>
          <Save size={16} className="mr-2" />
          {save.isPending ? "Salvando…" : "Salvar medição"}
        </Button>
      </form>
      <section className="space-y-3">
        <h3 className="font-semibold">Histórico ({data?.snapshots.length ?? 0})</h3>
        {!data?.snapshots.length ? (
          <p className="text-sm text-muted-foreground">Ainda não há registros de métricas.</p>
        ) : (
          data.snapshots.map((snapshot) => (
            <article key={snapshot.id} className="rounded-xl border border-border bg-card p-4">
              <h4 className="font-medium">
                {new Date(`${snapshot.measured_at}T12:00:00`).toLocaleDateString("pt-BR", {
                  timeZone: "America/Sao_Paulo",
                })}
              </h4>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <p>Instagram · seguidores: {number(snapshot.instagram_followers)}</p>
                <p>Instagram · alcance: {number(snapshot.instagram_reach)}</p>
                <p>Instagram · engajamento: {number(snapshot.instagram_engagement, true)}</p>
                <p>Spotify · ouvintes mensais: {number(snapshot.spotify_monthly_listeners)}</p>
                <p>Spotify · streams: {number(snapshot.spotify_streams)}</p>
                <p>YouTube · inscritos: {number(snapshot.youtube_subscribers)}</p>
              </div>
              {snapshot.notes && (
                <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                  {snapshot.notes}
                </p>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
