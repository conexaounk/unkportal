import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProposalDocument } from "../components/ProposalDocument";
import { publicProposalQuery, useRespondToProposal } from "../hooks/usePublicProposal";

export function PublicProposal({ token }: { token: string }) {
  const { data } = useSuspenseQuery(publicProposalQuery(token));
  const response = useRespondToProposal(token);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [decision, setDecision] = useState<"Aceita" | "Ajustes solicitados" | "Recusada">("Aceita");
  const [error, setError] = useState("");
  const busy = response.isPending;
  const expired =
    !!data.valid_until && new Date(`${data.valid_until}T23:59:59-03:00`).getTime() < Date.now();
  const respond = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (decision === "Aceita" && name.trim().length < 2) {
      setError("Informe seu nome para aceitar.");
      return;
    }
    try {
      await response.mutateAsync({ decision, name, comment });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível registrar sua resposta.");
    }
  };
  return (
    <main className="min-h-dvh bg-background px-5 py-10 text-foreground">
      <div className="mx-auto max-w-3xl space-y-8">
        <p className="text-sm text-muted-foreground">
          Versão {data.version} · {expired && data.status === "Enviada" ? "Expirada" : data.status}
        </p>
        <ProposalDocument
          title={data.title}
          scope={data.scope}
          total={data.total}
          validUntil={data.valid_until}
          artistName={data.artist_name}
        />
        {data.status === "Enviada" && !expired ? (
          <form onSubmit={respond} className="space-y-4 border-t border-border pt-6">
            <h2 className="text-xl font-semibold">Sua resposta</h2>
            <fieldset disabled={busy} className="space-y-4">
              <div className="flex flex-wrap gap-4">
                {(["Aceita", "Ajustes solicitados", "Recusada"] as const).map((value) => (
                  <label key={value} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="decision"
                      value={value}
                      checked={decision === value}
                      onChange={() => setDecision(value)}
                    />
                    {value === "Aceita"
                      ? "Aceitar proposta"
                      : value === "Recusada"
                        ? "Recusar"
                        : "Solicitar ajustes"}
                  </label>
                ))}
              </div>
              <label className="block text-sm">
                Seu nome
                <Input
                  required={decision === "Aceita"}
                  minLength={decision === "Aceita" ? 2 : undefined}
                  maxLength={200}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="block text-sm">
                Comentário
                <Textarea
                  maxLength={5000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </label>
              <Button type="submit">{busy ? "Registrando…" : "Confirmar resposta"}</Button>
            </fieldset>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </form>
        ) : (
          <p role="status" className="border-t border-border pt-6 text-sm">
            {expired && data.status === "Enviada"
              ? "O prazo desta proposta terminou. Solicite uma nova versão ao gestor."
              : data.status === "Aceita"
                ? `Proposta aceita${data.accepted_name ? ` por ${data.accepted_name}` : ""}.`
                : `Resposta registrada: ${data.status}.`}
          </p>
        )}
      </div>
    </main>
  );
}
