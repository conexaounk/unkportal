import { PORTAL_MODULES } from "../lib/artist-program";
import { money } from "../lib/money";
import { proposalTotal, type ProposalScope } from "../lib/proposal";

export function ProposalDocument({
  title,
  scope,
  validUntil,
  artistName,
  total,
}: {
  title: string;
  scope: ProposalScope;
  validUntil: string | null;
  artistName: string;
  total?: number;
}) {
  return (
    <div className="space-y-6 break-words text-foreground">
      <header className="border-b border-border pb-5">
        <p className="text-xs font-semibold text-primary">UNK MUSIC · PROPOSTA COMERCIAL</p>
        <h2 className="mt-2 text-2xl font-semibold">{title || "Proposta comercial"}</h2>
        <p className="mt-2 text-muted-foreground">{artistName}</p>
        {validUntil && (
          <p className="mt-1 text-sm text-muted-foreground">
            Válida até {new Date(`${validUntil}T12:00:00`).toLocaleDateString("pt-BR")}
          </p>
        )}
      </header>
      {scope.objective && (
        <section>
          <h3 className="mb-2 font-semibold">Objetivo</h3>
          <p className="whitespace-pre-wrap text-sm leading-7">{scope.objective}</p>
        </section>
      )}
      <section>
        <h3 className="mb-3 font-semibold">Serviços</h3>
        {scope.services.map((s, i) => (
          <article key={i} className="border-b border-border py-4 last:border-0">
            <div className="flex flex-wrap justify-between gap-2">
              <h4 className="font-medium">{s.name}</h4>
              <strong>{money(s.unit_price * s.quantity)}</strong>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {s.quantity} × {money(s.unit_price)} / {s.billing_unit}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{s.description}</p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted-foreground">
              {s.deliverables.filter(Boolean).map((d, j) => (
                <li key={j}>{d}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
      <section>
        <h3 className="mb-2 font-semibold">Portal do artista</h3>
        <p className="text-sm">
          {PORTAL_MODULES.filter((m) => scope.portal_modules.includes(m.key))
            .map((m) => m.label)
            .join(" · ") || "Nenhum módulo"}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">Duração: {scope.duration_days} dias</p>
      </section>
      <dl className="grid grid-cols-2 gap-4 border-y border-border py-5">
        <div>
          <dt className="text-sm text-muted-foreground">Investimento total</dt>
          <dd className="mt-1 text-xl font-semibold">
            {money(total ?? proposalTotal(scope.services))}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Entrada</dt>
          <dd className="mt-1 text-xl font-semibold">{money(scope.activation_amount)}</dd>
        </div>
      </dl>
      {scope.conditions && (
        <section>
          <h3 className="mb-2 font-semibold">Condições</h3>
          <p className="whitespace-pre-wrap text-sm leading-7">{scope.conditions}</p>
        </section>
      )}
    </div>
  );
}
