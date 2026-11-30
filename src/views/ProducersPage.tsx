import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Search,
  ShieldAlert,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import type { Tables } from "../integrations/supabase/types";
import { supabase } from "../integrations/supabase/client";

type Producer = Tables<"producers">;
type EditableProducer = Omit<Producer, "id" | "profile_id" | "created_at" | "updated_at">;

const emptyForm: EditableProducer = {
  company_name: "",
  fantasy_name: "",
  cnpj: "",
  address: "",
  city: "",
  state: "",
  cep: "",
  commercial_phone: "",
  contact_phone: "",
  contact_person: "",
  owner_name: "",
  rating: 0,
  admin_notes: "",
  avatar_url: "",
  email: "",
  unk_pix: "",
  agency: "",
  account_number: "",
  bank_name: "",
  bank_account: "",
  logo_url: "",
  website: "",
  default_commission_rate: 0,
};

function toForm(producer: Producer): EditableProducer {
  return {
    company_name: producer.company_name,
    fantasy_name: producer.fantasy_name,
    cnpj: producer.cnpj ?? "",
    address: producer.address ?? "",
    city: producer.city,
    state: producer.state,
    cep: producer.cep ?? "",
    commercial_phone: producer.commercial_phone ?? "",
    contact_phone: producer.contact_phone ?? "",
    contact_person: producer.contact_person,
    owner_name: producer.owner_name ?? "",
    rating: producer.rating ?? 0,
    admin_notes: producer.admin_notes ?? "",
    avatar_url: producer.avatar_url ?? "",
    email: producer.email ?? "",
    unk_pix: producer.unk_pix ?? "",
    agency: producer.agency ?? "",
    account_number: producer.account_number ?? "",
    bank_name: producer.bank_name ?? "",
    bank_account: producer.bank_account ?? "",
    logo_url: producer.logo_url ?? "",
    website: producer.website ?? "",
    default_commission_rate: producer.default_commission_rate ?? 0,
  };
}

function display(value: string | number | null | undefined, fallback = "Não informado") {
  return value === null || value === undefined || value === "" ? fallback : String(value);
}

function initials(producer: Producer) {
  return (producer.fantasy_name || producer.company_name).trim().slice(0, 2).toUpperCase();
}

function ProducerAvatar({ producer, large = false }: { producer: Producer; large?: boolean }) {
  const source = producer.logo_url || producer.avatar_url;
  return <div className={`producer-avatar ${large ? "producer-avatar-large" : ""}`}>
    {source ? <img src={source} alt={`Logo de ${producer.fantasy_name}`} /> : <span>{initials(producer)}</span>}
  </div>;
}

function Field({ label, value, onChange, required = false, type = "text", placeholder }: {
  label: string;
  value: string | number | null | undefined;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  placeholder?: string;
}) {
  return <label className="producer-field"><span>{label}{required && <b> *</b>}</span><input required={required} type={type} value={value ?? ""} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} /></label>;
}

function DataItem({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return <div className="producer-data-item"><Icon size={15} /><div><span>{label}</span><strong>{value}</strong></div></div>;
}

export default function ProducersPage() {
  const [producers, setProducers] = useState<Producer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<EditableProducer>(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const loadProducers = useCallback(async () => {
    setIsLoading(true);
    const { data, error: queryError } = await supabase.from("producers").select("*").order("updated_at", { ascending: false }).order("created_at", { ascending: false });
    if (queryError) {
      console.error("Não foi possível carregar os produtores:", queryError);
      setError("Não foi possível carregar os produtores. Verifique sua permissão ou tente novamente.");
    } else {
      setProducers(data ?? []);
      setError("");
    }
    setIsLoading(false);
  }, []);

  useEffect(() => { void loadProducers(); }, [loadProducers]);

  const selected = producers.find((producer) => producer.id === selectedId) ?? null;
  const filteredProducers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return producers;
    return producers.filter((producer) => [producer.fantasy_name, producer.company_name, producer.contact_person, producer.city, producer.state, producer.email].filter(Boolean).join(" ").toLowerCase().includes(normalized));
  }, [producers, query]);

  function openProducer(producer: Producer) {
    setSelectedId(producer.id);
    setForm(toForm(producer));
    setIsEditing(false);
    setActionError("");
  }

  function updateForm(key: keyof EditableProducer, value: string) {
    setForm((current) => ({ ...current, [key]: key === "rating" || key === "default_commission_rate" ? (value === "" ? null : Number(value)) : value }));
  }

  async function saveProducer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setIsSaving(true);
    setActionError("");
    const payload = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value === "" ? null : value]));
    const { data, error: updateError } = await supabase.from("producers").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", selected.id).select("*").single();
    if (updateError) {
      console.error("Não foi possível atualizar o produtor:", updateError);
      setActionError("Não foi possível salvar as alterações. Confira os dados e tente novamente.");
    } else if (data) {
      setProducers((current) => current.map((producer) => producer.id === data.id ? data : producer));
      setForm(toForm(data));
      setIsEditing(false);
    }
    setIsSaving(false);
  }

  async function deleteProducer() {
    if (!selected) return;
    setIsDeleting(true);
    setActionError("");
    const { error: deleteError } = await supabase.from("producers").delete().eq("id", selected.id);
    if (deleteError) {
      console.error("Não foi possível excluir o produtor:", deleteError);
      setActionError("Não foi possível excluir este produtor. Existem registros relacionados ou sua conta não tem permissão.");
      setIsDeleting(false);
      setShowDeleteConfirm(false);
      return;
    }
    setProducers((current) => current.filter((producer) => producer.id !== selected.id));
    setSelectedId(null);
    setShowDeleteConfirm(false);
    setIsDeleting(false);
  }

  if (selected) {
    return <ProducerProfile
      producer={selected}
      form={form}
      isEditing={isEditing}
      isSaving={isSaving}
      isDeleting={isDeleting}
      actionError={actionError}
      showDeleteConfirm={showDeleteConfirm}
      onBack={() => { setSelectedId(null); setIsEditing(false); setActionError(""); }}
      onEdit={() => { setActionError(""); setIsEditing(true); }}
      onCancel={() => { setForm(toForm(selected)); setIsEditing(false); setActionError(""); }}
      onChange={updateForm}
      onSave={saveProducer}
      onDelete={() => setShowDeleteConfirm(true)}
      onCancelDelete={() => setShowDeleteConfirm(false)}
      onConfirmDelete={() => void deleteProducer()}
    />;
  }

  return <div className="management-page producers-management-page">
    <section className="management-header"><div><p className="eyebrow">WORKSPACE · GESTÃO</p><h1>Produtores</h1><p className="page-subtitle">Centralize os parceiros comerciais, contatos e condições de operação da UNK.</p></div></section>
    {error && <div className="producer-alert" role="alert"><ShieldAlert size={16} />{error}<button onClick={() => void loadProducers()}>Tentar novamente</button></div>}
    {actionError && <div className="producer-alert producer-alert-error" role="alert"><ShieldAlert size={16} />{actionError}<button onClick={() => setActionError("")} aria-label="Fechar aviso"><X size={15} /></button></div>}
    <section className="producer-overview"><div><span className="hero-kicker"><span className="live-dot" /> BASE COMERCIAL</span><h2>Relações que<br /><i>movem a operação.</i></h2><p>Tenha os dados essenciais dos produtores acessíveis para cada contratação e evento.</p></div><div className="producer-overview-stat"><strong>{producers.length}</strong><span>produtores<br />cadastrados</span></div></section>
    <section className="metric-grid producer-metrics"><div className="metric-card metric-featured"><div className="metric-icon"><Users size={18} /></div><span>Total de produtores</span><strong>{producers.length}</strong><small>cadastros na base</small></div><div className="metric-card"><div className="metric-icon soft-peach"><MapPin size={18} /></div><span>Cidades atendidas</span><strong>{new Set(producers.map((producer) => `${producer.city}-${producer.state}`)).size}</strong><small className="neutral-small">localizações únicas</small></div><div className="metric-card"><div className="metric-icon soft-blue"><Check size={18} /></div><span>Com contato</span><strong>{producers.filter((producer) => producer.email || producer.contact_phone || producer.commercial_phone).length}</strong><small className="neutral-small">cadastros acionáveis</small></div></section>
    <div className="management-toolbar"><div><span className="eyebrow">CADASTROS</span></div><div className="toolbar-actions"><div className="inline-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar produtor" aria-label="Buscar produtor" /></div></div></div>
    {isLoading ? <div className="empty-management"><strong>Carregando produtores...</strong><span>Consultando a base comercial.</span></div> : filteredProducers.length === 0 ? <div className="empty-management"><strong>{producers.length ? "Nenhum produtor encontrado" : "Nenhum produtor cadastrado"}</strong><span>{producers.length ? "Tente buscar por outro nome, cidade ou contato." : "Quando houver cadastros no Supabase, eles aparecerão aqui."}</span></div> : <div className="producer-list">{filteredProducers.map((producer) => <button className="producer-list-row" key={producer.id} onClick={() => openProducer(producer)}><ProducerAvatar producer={producer} /><div className="producer-row-name"><strong>{producer.fantasy_name}</strong><span>{producer.company_name}</span></div><div className="producer-row-detail"><span className="eyebrow">CONTATO</span><strong>{producer.contact_person}</strong></div><div className="producer-row-detail"><span className="eyebrow">LOCALIZAÇÃO</span><strong>{producer.city} / {producer.state}</strong></div><div className="producer-row-contact">{producer.email ? <Mail size={14} /> : <Phone size={14} />}<span>{display(producer.email || producer.contact_phone || producer.commercial_phone)}</span></div><ArrowRight size={16} className="producer-row-arrow" /></button>)}</div>}
  </div>;
}

function ProducerProfile({ producer, form, isEditing, isSaving, isDeleting, actionError, showDeleteConfirm, onBack, onEdit, onCancel, onChange, onSave, onDelete, onCancelDelete, onConfirmDelete }: {
  producer: Producer; form: EditableProducer; isEditing: boolean; isSaving: boolean; isDeleting: boolean; actionError: string; showDeleteConfirm: boolean;
  onBack: () => void; onEdit: () => void; onCancel: () => void; onChange: (key: keyof EditableProducer, value: string) => void; onSave: (event: FormEvent<HTMLFormElement>) => void; onDelete: () => void; onCancelDelete: () => void; onConfirmDelete: () => void;
}) {
  const update = (key: keyof EditableProducer) => (value: string) => onChange(key, value);
  return <div className="management-page producer-profile-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={15} /> Voltar para produtores</button>
    <section className="producer-profile-hero"><ProducerAvatar producer={producer} large /><div className="producer-profile-title"><span className="hero-kicker">PERFIL DO PRODUTOR</span><h1>{producer.fantasy_name}</h1><p>{producer.company_name} · {producer.city} / {producer.state}</p><div className="producer-profile-tags"><span><MapPin size={12} /> {producer.city}, {producer.state}</span>{producer.email && <span><Mail size={12} /> {producer.email}</span>}</div></div><div className="producer-profile-actions">{!isEditing && <button className="primary-button" onClick={onEdit}><Pencil size={15} /> Editar cadastro</button>}{!isEditing && <button className="danger-button" onClick={onDelete}><Trash2 size={15} /> Excluir</button>}</div></section>
    {actionError && <div className="producer-alert producer-alert-error" role="alert"><ShieldAlert size={16} />{actionError}</div>}
    {isEditing ? <form className="producer-edit-form" onSubmit={onSave}><div className="producer-form-heading"><div><span className="eyebrow">MODO DE EDIÇÃO</span><h2>Dados do cadastro</h2></div><span className="required-note">* campos obrigatórios</span></div><section className="producer-form-section"><div className="producer-section-heading"><Building2 size={16} /><div><h3>Identidade comercial</h3><p>Como o produtor é identificado na operação.</p></div></div><div className="producer-form-grid"><Field label="Nome fantasia" required value={form.fantasy_name} onChange={update("fantasy_name")} /><Field label="Razão social" required value={form.company_name} onChange={update("company_name")} /><Field label="CNPJ" value={form.cnpj} onChange={update("cnpj")} placeholder="00.000.000/0000-00" /><Field label="Nome do responsável" required value={form.contact_person} onChange={update("contact_person")} /><Field label="Nome do proprietário" value={form.owner_name} onChange={update("owner_name")} /><Field label="Website" type="url" value={form.website} onChange={update("website")} placeholder="https://" /></div></section><section className="producer-form-section"><div className="producer-section-heading"><Phone size={16} /><div><h3>Contato e localização</h3><p>Informações para falar com a equipe do produtor.</p></div></div><div className="producer-form-grid"><Field label="E-mail" type="email" value={form.email} onChange={update("email")} /><Field label="Telefone comercial" value={form.commercial_phone} onChange={update("commercial_phone")} /><Field label="Telefone do contato" value={form.contact_phone} onChange={update("contact_phone")} /><Field label="Endereço" value={form.address} onChange={update("address")} /><Field label="Cidade" required value={form.city} onChange={update("city")} /><Field label="Estado / UF" required value={form.state} onChange={update("state")} /><Field label="CEP" value={form.cep} onChange={update("cep")} /></div></section><section className="producer-form-section"><div className="producer-section-heading"><CreditCard size={16} /><div><h3>Financeiro</h3><p>Dados usados para pagamentos e acordos comerciais.</p></div></div><div className="producer-form-grid"><Field label="Banco" value={form.bank_name} onChange={update("bank_name")} /><Field label="Agência" value={form.agency} onChange={update("agency")} /><Field label="Conta" value={form.account_number} onChange={update("account_number")} /><Field label="Tipo de conta / banco" value={form.bank_account} onChange={update("bank_account")} /><Field label="UNK Pix" value={form.unk_pix} onChange={update("unk_pix")} /><Field label="Comissão padrão (%)" type="number" value={form.default_commission_rate ?? ""} onChange={update("default_commission_rate")} /></div></section><section className="producer-form-section"><div className="producer-section-heading"><UserRound size={16} /><div><h3>Observações internas</h3><p>Notas visíveis apenas para a equipe administrativa.</p></div></div><label className="producer-field"><span>Notas do administrador</span><textarea value={form.admin_notes ?? ""} onChange={(event) => onChange("admin_notes", event.target.value)} rows={4} /></label></section><div className="producer-form-actions"><button type="button" className="profile-secondary" onClick={onCancel}>Cancelar</button><button type="submit" className="primary-button" disabled={isSaving}>{isSaving ? "Salvando..." : <><Check size={15} /> Salvar alterações</>}</button></div></form> : <div className="producer-profile-content"><section className="producer-info-card"><div className="producer-card-heading"><div><span className="eyebrow">VISÃO GERAL</span><h2>Informações principais</h2></div><span className="producer-status"><span /> Cadastro ativo</span></div><div className="producer-data-grid"><DataItem icon={UserRound} label="Responsável" value={display(producer.contact_person)} /><DataItem icon={Mail} label="E-mail" value={display(producer.email)} /><DataItem icon={Phone} label="Telefone" value={display(producer.contact_phone || producer.commercial_phone)} /><DataItem icon={Building2} label="CNPJ" value={display(producer.cnpj)} /><DataItem icon={MapPin} label="Endereço" value={[producer.address, producer.city, producer.state, producer.cep].filter(Boolean).join(" · ") || "Não informado"} /><DataItem icon={Globe} label="Website" value={display(producer.website)} /></div></section><div className="producer-profile-columns"><section className="producer-info-card"><div className="producer-card-heading"><div><span className="eyebrow">PAGAMENTOS</span><h2>Dados financeiros</h2></div><CreditCard size={18} /></div><div className="producer-data-stack"><DataItem icon={Building2} label="Banco" value={display(producer.bank_name)} /><DataItem icon={CreditCard} label="Agência e conta" value={[producer.agency, producer.account_number].filter(Boolean).join(" · ") || "Não informado"} /><DataItem icon={Check} label="Comissão padrão" value={`${producer.default_commission_rate ?? 0}%`} /><DataItem icon={CreditCard} label="UNK Pix" value={display(producer.unk_pix)} /></div></section><section className="producer-info-card producer-notes-card"><div className="producer-card-heading"><div><span className="eyebrow">ANOTAÇÕES</span><h2>Notas internas</h2></div></div><p>{display(producer.admin_notes, "Nenhuma observação interna foi adicionada.")}</p></section></div><section className="producer-danger-zone"><div><span className="eyebrow">ÁREA DE RISCO</span><h3>Excluir este produtor</h3><p>A exclusão remove o cadastro da base comercial e não pode ser desfeita.</p></div><button className="danger-button" onClick={onDelete}><Trash2 size={15} /> Excluir cadastro</button></section></div>}
    {showDeleteConfirm && <div className="modal-backdrop"><div className="delete-modal"><div className="delete-modal-icon"><Trash2 size={20} /></div><h2>Excluir {producer.fantasy_name}?</h2><p>Essa ação removerá o cadastro do Supabase. Se houver registros relacionados, a exclusão poderá ser bloqueada pelo banco.</p><div className="modal-actions"><button className="profile-secondary" onClick={onCancelDelete}>Cancelar</button><button className="danger-button" onClick={onConfirmDelete} disabled={isDeleting}>{isDeleting ? "Excluindo..." : "Sim, excluir cadastro"}</button></div></div></div>}
  </div>;
}
