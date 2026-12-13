import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Check,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";

import { artistWorkerRequest } from "@/features/artists/lib/workerApi";
import type { EditableProducer, Producer } from "./lib/model";
import { display } from "./lib/model";
import { ProducerProfile } from "./components/ProducerProfile";
import { ProducerAvatar } from "./components/ProducerPrimitives";

type WorkerProducer = Record<string, unknown>;

function mapProducer(row: WorkerProducer): Producer {
  return {
    id: String(row.id),
    profile_id: String(row.perfil_id ?? ""),
    company_name: String(row.nome_empresa ?? ""),
    fantasy_name: String(row.nome_fantasia ?? ""),
    cnpj: (row.cnpj as string | null) ?? null,
    address: (row.endereco as string | null) ?? null,
    city: String(row.cidade ?? ""),
    state: String(row.estado ?? ""),
    cep: (row.cep as string | null) ?? null,
    commercial_phone: (row.telefone_comercial as string | null) ?? null,
    contact_phone: (row.telefone_contato as string | null) ?? null,
    contact_person: String(row.pessoa_contato ?? ""),
    owner_name: (row.nome_responsavel as string | null) ?? null,
    rating: (row.avaliacao as number | null) ?? null,
    admin_notes: (row.notas_administrativas as string | null) ?? null,
    avatar_url: (row.url_avatar as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    unk_pix: (row.chave_pix as string | null) ?? null,
    agency: (row.agencia as string | null) ?? null,
    account_number: (row.numero_conta as string | null) ?? null,
    bank_name: (row.nome_banco as string | null) ?? null,
    bank_account: (row.conta_bancaria as string | null) ?? null,
    logo_url: (row.url_logo as string | null) ?? null,
    website: (row.site as string | null) ?? null,
    default_commission_rate: (row.taxa_comissao_padrao as number | null) ?? null,
    created_at: (row.criado_em as string | null) ?? null,
    updated_at: (row.atualizado_em as string | null) ?? null,
  };
}

function toWorkerPayload(payload: EditableProducer, profileId: string) {
  return {
    perfil_id: profileId,
    nome_empresa: payload.company_name,
    nome_fantasia: payload.fantasy_name,
    cnpj: payload.cnpj,
    endereco: payload.address,
    cidade: payload.city,
    estado: payload.state,
    cep: payload.cep,
    telefone_comercial: payload.commercial_phone,
    telefone_contato: payload.contact_phone,
    pessoa_contato: payload.contact_person,
    nome_responsavel: payload.owner_name,
    avaliacao: payload.rating,
    notas_administrativas: payload.admin_notes,
    url_avatar: payload.avatar_url,
    email: payload.email,
    chave_pix: payload.unk_pix,
    agencia: payload.agency,
    numero_conta: payload.account_number,
    nome_banco: payload.bank_name,
    conta_bancaria: payload.bank_account,
    url_logo: payload.logo_url,
    site: payload.website,
    taxa_comissao_padrao: payload.default_commission_rate,
  };
}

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
    try {
      const response = await artistWorkerRequest<{ data: WorkerProducer[] }>(
        "/api/produtores?limit=500",
      );
      setProducers(response.data.map(mapProducer));
      setError("");
    } catch (error) {
      console.error("Não foi possível carregar os produtores pelo Worker:", error);
      setError(
        "Não foi possível carregar os produtores. Verifique sua permissão ou tente novamente.",
      );
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadProducers();
  }, [loadProducers]);

  const selected = producers.find((producer) => producer.id === selectedId) ?? null;
  const filteredProducers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return producers;
    return producers.filter((producer) =>
      [
        producer.fantasy_name,
        producer.company_name,
        producer.contact_person,
        producer.city,
        producer.state,
        producer.email,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalized),
    );
  }, [producers, query]);

  function openProducer(producer: Producer) {
    setSelectedId(producer.id);
    setForm(toForm(producer));
    setIsEditing(false);
    setActionError("");
  }

  function updateForm(key: keyof EditableProducer, value: string) {
    setForm((current) => ({
      ...current,
      [key]:
        key === "rating" || key === "default_commission_rate"
          ? value === ""
            ? null
            : Number(value)
          : value,
    }));
  }

  async function saveProducer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setIsSaving(true);
    setActionError("");
    try {
      const response = await artistWorkerRequest<{ data: WorkerProducer }>(
        `/api/produtores/${encodeURIComponent(selected.id)}`,
        {
          method: "PUT",
          body: JSON.stringify(
            toWorkerPayload(
              Object.fromEntries(
                Object.entries(form).map(([key, value]) => [key, value === "" ? null : value]),
              ) as EditableProducer,
              selected.profile_id,
            ),
          ),
        },
      );
      const data = mapProducer(response.data);
      setProducers((current) =>
        current.map((producer) => (producer.id === data.id ? data : producer)),
      );
      setForm(toForm(data));
      setIsEditing(false);
    } catch (error) {
      console.error("Não foi possível atualizar o produtor:", error);
      setActionError("Não foi possível salvar as alterações. Confira os dados e tente novamente.");
    }
    setIsSaving(false);
  }

  async function deleteProducer() {
    if (!selected) return;
    setIsDeleting(true);
    setActionError("");
    try {
      await artistWorkerRequest(`/api/produtores/${encodeURIComponent(selected.id)}`, {
        method: "DELETE",
      });
    } catch (error) {
      console.error("Não foi possível excluir o produtor:", error);
      setActionError(
        "Não foi possível excluir este produtor. Existem registros relacionados ou sua conta não tem permissão.",
      );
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
    return (
      <ProducerProfile
        producer={selected}
        form={form}
        isEditing={isEditing}
        isSaving={isSaving}
        isDeleting={isDeleting}
        actionError={actionError}
        showDeleteConfirm={showDeleteConfirm}
        onBack={() => {
          setSelectedId(null);
          setIsEditing(false);
          setActionError("");
        }}
        onEdit={() => {
          setActionError("");
          setIsEditing(true);
        }}
        onCancel={() => {
          setForm(toForm(selected));
          setIsEditing(false);
          setActionError("");
        }}
        onChange={updateForm}
        onSave={saveProducer}
        onDelete={() => setShowDeleteConfirm(true)}
        onCancelDelete={() => setShowDeleteConfirm(false)}
        onConfirmDelete={() => void deleteProducer()}
      />
    );
  }

  return (
    <div className="management-page producers-management-page">
      <section className="management-header">
        <div>
          <p className="eyebrow">WORKSPACE · GESTÃO</p>
          <h1>Produtores</h1>
          <p className="page-subtitle">
            Centralize os parceiros comerciais, contatos e condições de operação da UNK.
          </p>
        </div>
      </section>
      {error && (
        <div className="producer-alert" role="alert">
          <ShieldAlert size={16} />
          {error}
          <button onClick={() => void loadProducers()}>Tentar novamente</button>
        </div>
      )}
      {actionError && (
        <div className="producer-alert producer-alert-error" role="alert">
          <ShieldAlert size={16} />
          {actionError}
          <button onClick={() => setActionError("")} aria-label="Fechar aviso">
            <X size={15} />
          </button>
        </div>
      )}
      <section className="producer-overview">
        <div>
          <span className="hero-kicker">
            <span className="live-dot" /> BASE COMERCIAL
          </span>
          <h2>
            Relações que
            <br />
            <i>movem a operação.</i>
          </h2>
          <p>Tenha os dados essenciais dos produtores acessíveis para cada contratação e evento.</p>
        </div>
        <div className="producer-overview-stat">
          <strong>{producers.length}</strong>
          <span>
            produtores
            <br />
            cadastrados
          </span>
        </div>
      </section>
      <section className="metric-grid producer-metrics">
        <div className="metric-card metric-featured">
          <div className="metric-icon">
            <Users size={18} />
          </div>
          <span>Total de produtores</span>
          <strong>{producers.length}</strong>
          <small>cadastros na base</small>
        </div>
        <div className="metric-card">
          <div className="metric-icon soft-peach">
            <MapPin size={18} />
          </div>
          <span>Cidades atendidas</span>
          <strong>
            {new Set(producers.map((producer) => `${producer.city}-${producer.state}`)).size}
          </strong>
          <small className="neutral-small">localizações únicas</small>
        </div>
        <div className="metric-card">
          <div className="metric-icon soft-blue">
            <Check size={18} />
          </div>
          <span>Com contato</span>
          <strong>
            {
              producers.filter(
                (producer) => producer.email || producer.contact_phone || producer.commercial_phone,
              ).length
            }
          </strong>
          <small className="neutral-small">cadastros acionáveis</small>
        </div>
      </section>
      <div className="management-toolbar">
        <div>
          <span className="eyebrow">CADASTROS</span>
        </div>
        <div className="toolbar-actions">
          <div className="inline-search">
            <Search size={15} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar produtor"
              aria-label="Buscar produtor"
            />
          </div>
        </div>
      </div>
      {isLoading ? (
        <div className="empty-management">
          <strong>Carregando produtores...</strong>
          <span>Consultando a base comercial.</span>
        </div>
      ) : filteredProducers.length === 0 ? (
        <div className="empty-management">
          <strong>
            {producers.length ? "Nenhum produtor encontrado" : "Nenhum produtor cadastrado"}
          </strong>
          <span>
            {producers.length
              ? "Tente buscar por outro nome, cidade ou contato."
              : "Quando houver cadastros, eles aparecerão aqui."}
          </span>
        </div>
      ) : (
        <div className="producer-list">
          {filteredProducers.map((producer) => (
            <button
              className="producer-list-row"
              key={producer.id}
              onClick={() => openProducer(producer)}
            >
              <ProducerAvatar producer={producer} />
              <div className="producer-row-name">
                <strong>{producer.fantasy_name}</strong>
                <span>{producer.company_name}</span>
              </div>
              <div className="producer-row-detail">
                <span className="eyebrow">CONTATO</span>
                <strong>{producer.contact_person}</strong>
              </div>
              <div className="producer-row-detail">
                <span className="eyebrow">LOCALIZAÇÃO</span>
                <strong>
                  {producer.city} / {producer.state}
                </strong>
              </div>
              <div className="producer-row-contact">
                {producer.email ? <Mail size={14} /> : <Phone size={14} />}
                <span>
                  {display(producer.email || producer.contact_phone || producer.commercial_phone)}
                </span>
              </div>
              <ArrowRight size={16} className="producer-row-arrow" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
