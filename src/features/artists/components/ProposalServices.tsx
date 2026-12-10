import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CatalogService } from "../hooks/useProposal";
import type { ProposalService } from "../lib/proposal";
import { money } from "../lib/money";
export function ProposalServices({
  services,
  catalog,
  onChange,
}: {
  services: ProposalService[];
  catalog: CatalogService[];
  onChange: (v: ProposalService[]) => void;
}) {
  const update = (index: number, patch: Partial<ProposalService>) =>
    onChange(services.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  const add = (id: string) => {
    const c = catalog.find((s) => s.id === id);
    if (!c) return;
    onChange([
      ...services,
      {
        service_id: c.id,
        name: c.name,
        description: c.description ?? "",
        deliverables: Array.isArray(c.deliverables) ? c.deliverables.map(String) : [],
        billing_unit: c.billing_unit ?? "projeto",
        unit_price: c.suggested_price ?? 0,
        quantity: 1,
        total: c.suggested_price ?? 0,
      },
    ]);
  };
  return (
    <section className="space-y-4">
      <h3 className="text-base font-semibold">Serviços & entregas</h3>
      <Select value="" onValueChange={add}>
        <SelectTrigger aria-label="Adicionar serviço do catálogo">
          <SelectValue placeholder="Adicionar serviço do catálogo" />
        </SelectTrigger>
        <SelectContent>
          {catalog.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name} · {money(s.suggested_price ?? 0)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {!catalog.length && (
        <p className="text-sm text-muted-foreground">Nenhum serviço ativo no catálogo.</p>
      )}
      {!services.length && (
        <p className="text-sm text-muted-foreground">Nenhum serviço selecionado.</p>
      )}
      {services.map((s, index) => (
        <article
          key={`${s.service_id}-${index}`}
          className="space-y-3 rounded-lg border border-border bg-card p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <label className="min-w-0 flex-1 text-xs text-muted-foreground">
              Serviço
              <Input
                aria-label={`Nome do serviço ${index + 1}`}
                value={s.name}
                onChange={(e) => update(index, { name: e.target.value })}
              />
            </label>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="Remover serviço"
              aria-label={`Remover serviço ${index + 1}`}
              onClick={() => onChange(services.filter((_, i) => i !== index))}
            >
              <Trash2 size={16} />
            </Button>
          </div>
          <label className="block text-xs text-muted-foreground">
            Descrição
            <Textarea
              value={s.description}
              onChange={(e) => update(index, { description: e.target.value })}
            />
          </label>
          <label className="block text-xs text-muted-foreground">
            Entregas (uma por linha)
            <Textarea
              value={s.deliverables.join("\n")}
              onChange={(e) => update(index, { deliverables: e.target.value.split("\n") })}
            />
          </label>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <label className="text-xs text-muted-foreground">
              Preço unitário (R$)
              <Input
                type="number"
                min="0"
                step="0.01"
                value={s.unit_price}
                onChange={(e) => update(index, { unit_price: Number(e.target.value) })}
              />
            </label>
            <label className="text-xs text-muted-foreground">
              Quantidade
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={s.quantity}
                onChange={(e) => update(index, { quantity: Number(e.target.value) })}
              />
            </label>
            <label className="col-span-2 text-xs text-muted-foreground lg:col-span-1">
              Unidade de cobrança
              <Input
                value={s.billing_unit}
                onChange={(e) => update(index, { billing_unit: e.target.value })}
              />
            </label>
          </div>
          <p className="text-right text-sm font-semibold">{money(s.unit_price * s.quantity)}</p>
        </article>
      ))}
      <Button
        variant="outline"
        type="button"
        onClick={() =>
          onChange([
            ...services,
            {
              service_id: null,
              name: "Serviço personalizado",
              description: "",
              deliverables: [],
              billing_unit: "projeto",
              unit_price: 0,
              quantity: 1,
              total: 0,
            },
          ])
        }
      >
        <Plus size={16} className="mr-2" />
        Serviço personalizado
      </Button>
    </section>
  );
}
