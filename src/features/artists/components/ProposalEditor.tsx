import { useState } from "react";
import { Eye, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PORTAL_MODULES } from "../lib/artist-program";
import { normalizeScope, proposalTotal, type ProposalRow } from "../lib/proposal";
import { useProposalActions, type CatalogService } from "../hooks/useProposal";
import { ProposalServices } from "./ProposalServices";
import { ProposalDocument } from "./ProposalDocument";
import { money } from "../lib/money";

export function ProposalEditor({
  intakeId,
  artistName,
  initial,
  clone,
  catalog,
  onSaved,
  onCancel,
}: {
  intakeId: string;
  artistName: string;
  initial?: ProposalRow;
  clone?: boolean;
  catalog: CatalogService[];
  onSaved: (p: ProposalRow) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? `Proposta — ${artistName}`);
  const [valid, setValid] = useState(initial?.valid_until ?? "");
  const [scope, setScope] = useState(normalizeScope(initial?.scope));
  const [preview, setPreview] = useState(false);
  const { save } = useProposalActions(intakeId);
  const total = proposalTotal(scope.services);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const p = await save.mutateAsync({
        id: clone ? undefined : initial?.id,
        title,
        valid_until: valid || null,
        scope,
      });
      onSaved(p);
      toast.success("Rascunho salvo.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar.");
    }
  };
  return (
    <form onSubmit={submit} className="space-y-6">
      <fieldset disabled={save.isPending} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
          <label className="text-sm">
            Título
            <Input
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className="text-sm">
            Validade
            <Input type="date" value={valid} onChange={(e) => setValid(e.target.value)} />
          </label>
        </div>
        <label className="block text-sm">
          Objetivo
          <Textarea
            value={scope.objective}
            onChange={(e) => setScope({ ...scope, objective: e.target.value })}
          />
        </label>
        <ProposalServices
          catalog={catalog}
          services={scope.services}
          onChange={(services) => setScope({ ...scope, services })}
        />
        <section>
          <h3 className="mb-3 font-semibold">Módulos do portal</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {PORTAL_MODULES.map((m) => (
              <label key={m.key} className="flex items-start gap-3 text-sm">
                <Checkbox
                  checked={scope.portal_modules.includes(m.key)}
                  onCheckedChange={(checked) =>
                    setScope({
                      ...scope,
                      portal_modules: checked
                        ? [...scope.portal_modules, m.key]
                        : scope.portal_modules.filter((k) => k !== m.key),
                    })
                  }
                />
                <span>{m.label}</span>
              </label>
            ))}
          </div>
        </section>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            Duração (dias)
            <Input
              required
              type="number"
              min={1}
              max={3660}
              step={1}
              value={scope.duration_days}
              onChange={(e) => setScope({ ...scope, duration_days: Number(e.target.value) })}
            />
          </label>
          <label className="text-sm">
            Valor de entrada (R$)
            <Input
              type="number"
              min={0}
              max={total || undefined}
              step="0.01"
              value={scope.activation_amount}
              onChange={(e) => setScope({ ...scope, activation_amount: Number(e.target.value) })}
            />
          </label>
        </div>
        <label className="block text-sm">
          Condições
          <Textarea
            value={scope.conditions}
            onChange={(e) => setScope({ ...scope, conditions: e.target.value })}
          />
        </label>
      </fieldset>
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background py-4">
        <div>
          <span className="text-xs text-muted-foreground">Total calculado</span>
          <p className="text-xl font-semibold" aria-live="polite">
            {money(total)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={save.isPending}>
            Cancelar
          </Button>
          <Button type="button" variant="outline" onClick={() => setPreview(true)}>
            <Eye size={16} className="mr-2" />
            Prévia
          </Button>
          <Button type="submit" disabled={save.isPending}>
            <Save size={16} className="mr-2" />
            {save.isPending ? "Salvando…" : "Salvar rascunho"}
          </Button>
        </div>
      </div>
      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent className="max-h-[85dvh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Prévia da proposta</DialogTitle>
          </DialogHeader>
          <ProposalDocument
            title={title}
            scope={scope}
            validUntil={valid || null}
            artistName={artistName}
          />
        </DialogContent>
      </Dialog>
    </form>
  );
}
