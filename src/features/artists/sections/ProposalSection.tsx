import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CircleDollarSign, Copy, Eye, FilePlus, Pencil, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { proposalQuery, useProposalActions } from "../hooks/useProposal";
import { useArtist } from "../hooks/useArtist";
import { ProposalEditor } from "../components/ProposalEditor";
import { ProposalDocument } from "../components/ProposalDocument";
import { money } from "../lib/money";
import type { ProposalRow } from "../lib/proposal";

export function ProposalSection({ intakeId }: { intakeId: string }) {
  const { data } = useSuspenseQuery(proposalQuery(intakeId));
  const { artist } = useArtist(intakeId);
  const [editing, setEditing] = useState<{ initial?: ProposalRow; clone?: boolean } | null>(null);
  const [preview, setPreview] = useState<ProposalRow | null>(null);
  const [confirm, setConfirm] = useState<ProposalRow | null>(null);
  const { send } = useProposalActions(intakeId);
  const artistName = artist?.artist_name ?? "Artista";
  const copy = async (p: ProposalRow) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/proposta/${p.private_token}`);
      toast.success("Link privado copiado.");
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  };
  const sendProposal = async () => {
    if (!confirm) return;
    try {
      await send.mutateAsync(confirm);
      setConfirm(null);
      toast.success("Proposta enviada. O link privado está disponível.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível enviar.");
    }
  };
  if (editing)
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">
          {editing.clone ? "Nova versão" : editing.initial ? "Editar rascunho" : "Nova proposta"}
        </h2>
        <ProposalEditor
          intakeId={intakeId}
          artistName={artistName}
          initial={editing.initial}
          clone={editing.clone}
          catalog={data.catalog}
          onCancel={() => setEditing(null)}
          onSaved={() => setEditing(null)}
        />
      </div>
    );
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h2 className="text-xl font-semibold">Proposta comercial</h2>
        <Button onClick={() => setEditing({})} disabled={artist?.status !== "completed"}>
          <FilePlus size={16} className="mr-2" />
          Nova proposta
        </Button>
      </header>
      {artist?.status !== "completed" && (
        <p className="text-sm text-muted-foreground">
          A proposta estará disponível após a conclusão do questionário.
        </p>
      )}
      {!data.proposals.length && (
        <p className="py-8 text-muted-foreground">Nenhuma proposta criada para este artista.</p>
      )}
      <section className="space-y-4">
        <h3 className="font-semibold">Histórico de versões</h3>
        {data.proposals.map((p) => (
          <article key={p.id} className="rounded-lg border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  Versão {p.version} · {p.status}
                </p>
                <h4 className="mt-1 text-lg font-semibold">{p.title}</h4>
              </div>
              <strong>{money(p.total)}</strong>
            </div>
            <dl className="my-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              <div>Criada: {new Date(p.created_at).toLocaleString("pt-BR")}</div>
              {p.valid_until && (
                <div>
                  Validade: {new Date(`${p.valid_until}T12:00:00`).toLocaleDateString("pt-BR")}
                </div>
              )}
              {p.sent_at && <div>Enviada: {new Date(p.sent_at).toLocaleString("pt-BR")}</div>}
              {p.responded_at && (
                <div>Resposta: {new Date(p.responded_at).toLocaleString("pt-BR")}</div>
              )}
              {p.accepted_name && <div>Aceita por: {p.accepted_name}</div>}
            </dl>
            {p.artist_comment && (
              <blockquote className="mb-4 whitespace-pre-wrap border-l-2 border-primary pl-4 text-sm">
                {p.artist_comment}
              </blockquote>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setPreview(p)}>
                <Eye size={14} className="mr-2" />
                Prévia
              </Button>
              {p.status === "Rascunho" ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => setEditing({ initial: p })}>
                    <Pencil size={14} className="mr-2" />
                    Editar
                  </Button>
                  <Button size="sm" onClick={() => setConfirm(p)}>
                    <Send size={14} className="mr-2" />
                    Enviar proposta
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing({ initial: p, clone: true })}
                  >
                    <FilePlus size={14} className="mr-2" />
                    Criar nova versão
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void copy(p)}>
                    <Copy size={14} className="mr-2" />
                    Copiar link privado
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/proposta/$token" params={{ token: p.private_token }} target="_blank">
                      Abrir link
                    </Link>
                  </Button>
                </>
              )}
              {p.status === "Aceita" && !artist?.contract && (
                <Button asChild size="sm">
                  <Link to="/admin/artistas/$intakeId/contrato" params={{ intakeId }}>
                    <CircleDollarSign size={14} className="mr-2" />
                    Confirmar pagamento
                  </Link>
                </Button>
              )}
              {p.status === "Aceita" && (
                <Button asChild size="sm" variant="outline">
                  <Link to="/admin/artistas/$intakeId/dossie" params={{ intakeId }}>
                    Dossiê do artista
                  </Link>
                </Button>
              )}
            </div>
          </article>
        ))}
      </section>
      <Dialog
        open={!!preview}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        <DialogContent className="max-h-[85dvh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Prévia · Versão {preview?.version}</DialogTitle>
          </DialogHeader>
          {preview && (
            <ProposalDocument
              title={preview.title}
              scope={preview.scope}
              total={preview.total}
              validUntil={preview.valid_until}
              artistName={artistName}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open && !send.isPending) setConfirm(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enviar esta versão?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Após o envio, esta versão não poderá ser editada. Alterações deverão ser feitas em uma
            nova versão.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={send.isPending} onClick={() => setConfirm(null)}>
              Cancelar
            </Button>
            <Button disabled={send.isPending} onClick={() => void sendProposal()}>
              {send.isPending ? "Enviando…" : "Confirmar envio"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
