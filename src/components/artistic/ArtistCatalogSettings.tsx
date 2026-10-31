/* eslint-disable @typescript-eslint/no-explicit-any -- Artistic catalog tables are absent from generated Supabase types. */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Check, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

type Service = {
  id: string;
  name: string;
  description: string;
  deliverables: string[];
  suggested_price: number | null;
  billing_unit: string;
  active: boolean;
  sort_order: number;
};

type InvestmentRange = {
  id: string;
  label: string;
  active: boolean;
  sort_order: number;
};

const inputClass = "border-white/10 bg-white/[.035] text-white placeholder:text-white/35";

export default function ArtistCatalogSettings() {
  const [services, setServices] = useState<Service[]>([]);
  const [ranges, setRanges] = useState<InvestmentRange[]>([]);
  const [newService, setNewService] = useState({ name: "", description: "", price: "", unit: "projeto", deliverables: "" });
  const [newRange, setNewRange] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [serviceResult, rangeResult] = await Promise.all([
      (supabase as any).from("artistic_service_catalog").select("*").order("sort_order"),
      (supabase as any).from("artistic_service_investment_ranges").select("*").order("sort_order"),
    ]);
    if (serviceResult.error || rangeResult.error) {
      toast.error("Não foi possível carregar o catálogo artístico.");
      return;
    }
    setServices(serviceResult.data || []);
    setRanges(rangeResult.data || []);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const addService = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    const { error } = await (supabase as any).from("artistic_service_catalog").insert({
      name: newService.name.trim(),
      description: newService.description.trim(),
      suggested_price: newService.price ? Number(newService.price) : null,
      billing_unit: newService.unit.trim() || "projeto",
      deliverables: newService.deliverables.split("\n").map((item) => item.trim()).filter(Boolean),
      sort_order: services.length + 1,
      active: true,
    });
    setBusy(false);
    if (error) toast.error("Não foi possível cadastrar o serviço.");
    else {
      setNewService({ name: "", description: "", price: "", unit: "projeto", deliverables: "" });
      toast.success("Serviço cadastrado.");
      await load();
    }
  };

  const saveService = async (service: Service) => {
    const { error } = await (supabase as any).from("artistic_service_catalog").update({
      name: service.name.trim(),
      description: service.description.trim(),
      suggested_price: service.suggested_price,
      billing_unit: service.billing_unit.trim(),
      deliverables: service.deliverables,
      active: service.active,
    }).eq("id", service.id);
    if (error) toast.error("Não foi possível salvar o serviço.");
    else toast.success("Serviço atualizado.");
  };

  const reorder = async (service: Service, direction: -1 | 1) => {
    const sorted = [...services].sort((a, b) => a.sort_order - b.sort_order);
    const index = sorted.findIndex((item) => item.id === service.id);
    const other = sorted[index + direction];
    if (!other) return;
    const [first, second] = await Promise.all([
      (supabase as any).from("artistic_service_catalog").update({ sort_order: other.sort_order }).eq("id", service.id),
      (supabase as any).from("artistic_service_catalog").update({ sort_order: service.sort_order }).eq("id", other.id),
    ]);
    if (first.error || second.error) toast.error("Não foi possível reorganizar os serviços.");
    else await load();
  };

  const addRange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { error } = await (supabase as any).from("artistic_service_investment_ranges").insert({ label: newRange.trim(), sort_order: ranges.length + 1 });
    if (error) toast.error("Não foi possível cadastrar a faixa.");
    else {
      setNewRange("");
      await load();
    }
  };

  const saveRange = async (range: InvestmentRange) => {
    const { error } = await (supabase as any).from("artistic_service_investment_ranges").update({ label: range.label.trim(), active: range.active }).eq("id", range.id);
    if (error) toast.error("Não foi possível salvar a faixa.");
    else toast.success("Faixa atualizada.");
  };

  const updateService = (id: string, patch: Partial<Service>) => setServices((current) => current.map((service) => service.id === id ? { ...service, ...patch } : service));
  const updateRange = (id: string, patch: Partial<InvestmentRange>) => setRanges((current) => current.map((range) => range.id === id ? { ...range, ...patch } : range));

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Catálogo de serviços artísticos</h2>
          <p className="mt-1 text-sm text-muted-foreground">Serviços cadastrados são usados na montagem de propostas.</p>
        </div>
        <form onSubmit={addService} className="grid gap-3 rounded-lg border p-4 md:grid-cols-2">
          <Input required maxLength={120} placeholder="Nome do serviço" value={newService.name} onChange={(event) => setNewService({ ...newService, name: event.target.value })} className={inputClass} />
          <Input type="number" min="0" step="0.01" placeholder="Preço sugerido" value={newService.price} onChange={(event) => setNewService({ ...newService, price: event.target.value })} className={inputClass} />
          <Input placeholder="Unidade: projeto, mês…" value={newService.unit} onChange={(event) => setNewService({ ...newService, unit: event.target.value })} className={inputClass} />
          <Input placeholder="Resumo do serviço" value={newService.description} onChange={(event) => setNewService({ ...newService, description: event.target.value })} className={inputClass} />
          <Textarea placeholder="Entregas, uma por linha" value={newService.deliverables} onChange={(event) => setNewService({ ...newService, deliverables: event.target.value })} className={`${inputClass} md:col-span-2`} />
          <Button disabled={busy} className="md:col-span-2"><Plus className="mr-2 h-4 w-4" />Cadastrar serviço</Button>
        </form>
        <div className="divide-y rounded-lg border">
          {services.map((service, index) => (
            <article key={service.id} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
              <div className="space-y-2">
                <Input aria-label="Nome do serviço" value={service.name} onChange={(event) => updateService(service.id, { name: event.target.value })} className={inputClass} />
                <Textarea aria-label="Entregas do serviço" value={Array.isArray(service.deliverables) ? service.deliverables.join("\n") : ""} onChange={(event) => updateService(service.id, { deliverables: event.target.value.split("\n").map((item) => item.trim()).filter(Boolean) })} className={inputClass} />
              </div>
              <div className="space-y-2">
                <Input aria-label="Descrição do serviço" value={service.description} onChange={(event) => updateService(service.id, { description: event.target.value })} className={inputClass} />
                <div className="grid grid-cols-2 gap-2">
                  <Input aria-label="Preço sugerido" type="number" min="0" step="0.01" value={service.suggested_price ?? ""} onChange={(event) => updateService(service.id, { suggested_price: event.target.value ? Number(event.target.value) : null })} className={inputClass} />
                  <Input aria-label="Unidade de cobrança" value={service.billing_unit} onChange={(event) => updateService(service.id, { billing_unit: event.target.value })} className={inputClass} />
                </div>
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <input type="checkbox" checked={service.active} onChange={(event) => updateService(service.id, { active: event.target.checked })} />
                  Ativo em novas propostas
                </label>
              </div>
              <div className="flex items-start gap-1 md:flex-col">
                <Button type="button" size="icon" variant="ghost" title="Mover para cima" disabled={index === 0} onClick={() => void reorder(service, -1)}><ArrowUp size={16} /></Button>
                <Button type="button" size="icon" variant="ghost" title="Mover para baixo" disabled={index === services.length - 1} onClick={() => void reorder(service, 1)}><ArrowDown size={16} /></Button>
                <Button type="button" size="icon" variant="outline" title="Salvar serviço" onClick={() => void saveService(service)}><Check size={16} /></Button>
              </div>
            </article>
          ))}
          {!services.length && <p className="p-5 text-sm text-muted-foreground">Nenhum serviço cadastrado.</p>}
        </div>
      </section>
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Faixas de investimento</h2>
          <p className="mt-1 text-sm text-muted-foreground">Opções exibidas no questionário de pré-cadastro.</p>
        </div>
        <form onSubmit={addRange} className="flex gap-2">
          <Input required maxLength={120} value={newRange} onChange={(event) => setNewRange(event.target.value)} placeholder="Nova faixa" className={inputClass} />
          <Button type="submit" variant="outline" aria-label="Adicionar faixa"><Plus size={16} /></Button>
        </form>
        <div className="divide-y rounded-lg border">
          {ranges.map((range) => (
            <div key={range.id} className="flex flex-wrap items-center gap-3 p-3">
              <Input value={range.label} onChange={(event) => updateRange(range.id, { label: event.target.value })} aria-label="Faixa de investimento" className={`min-w-48 flex-1 ${inputClass}`} />
              <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={range.active} onChange={(event) => updateRange(range.id, { active: event.target.checked })} />Ativa</label>
              <Button type="button" size="icon" variant="outline" title="Salvar faixa" onClick={() => void saveRange(range)}><Check size={16} /></Button>
            </div>
          ))}
          {!ranges.length && <p className="p-5 text-sm text-muted-foreground">Nenhuma faixa cadastrada.</p>}
        </div>
      </section>
    </div>
  );
}
