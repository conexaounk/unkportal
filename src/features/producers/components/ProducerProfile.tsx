import type { FormEvent } from "react";
import {
  ArrowLeft,
  Building2,
  Check,
  CreditCard,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldAlert,
  Trash2,
  UserRound,
} from "lucide-react";
import type { EditableProducer, Producer } from "../lib/model";
import { display } from "../lib/model";
import { ProducerAvatar, ProducerDataItem, ProducerField } from "./ProducerPrimitives";

export function ProducerProfile({
  producer,
  form,
  isEditing,
  isSaving,
  isDeleting,
  actionError,
  showDeleteConfirm,
  onBack,
  onEdit,
  onCancel,
  onChange,
  onSave,
  onDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  producer: Producer;
  form: EditableProducer;
  isEditing: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  actionError: string;
  showDeleteConfirm: boolean;
  onBack: () => void;
  onEdit: () => void;
  onCancel: () => void;
  onChange: (key: keyof EditableProducer, value: string) => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}) {
  const update = (key: keyof EditableProducer) => (value: string) => onChange(key, value);
  return (
    <div className="management-page producer-profile-page">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={15} /> Voltar para produtores
      </button>
      <section className="producer-profile-hero">
        <ProducerAvatar producer={producer} large />
        <div className="producer-profile-title">
          <span className="hero-kicker">PERFIL DO PRODUTOR</span>
          <h1>{producer.fantasy_name}</h1>
          <p>
            {producer.company_name} · {producer.city} / {producer.state}
          </p>
          <div className="producer-profile-tags">
            <span>
              <MapPin size={12} /> {producer.city}, {producer.state}
            </span>
            {producer.email && (
              <span>
                <Mail size={12} /> {producer.email}
              </span>
            )}
          </div>
        </div>
        <div className="producer-profile-actions">
          {!isEditing && (
            <button className="primary-button" onClick={onEdit}>
              <Pencil size={15} /> Editar cadastro
            </button>
          )}
          {!isEditing && (
            <button className="danger-button" onClick={onDelete}>
              <Trash2 size={15} /> Excluir
            </button>
          )}
        </div>
      </section>
      {actionError && (
        <div className="producer-alert producer-alert-error" role="alert">
          <ShieldAlert size={16} />
          {actionError}
        </div>
      )}
      {isEditing ? (
        <form className="producer-edit-form" onSubmit={onSave}>
          <div className="producer-form-heading">
            <div>
              <span className="eyebrow">MODO DE EDIÇÃO</span>
              <h2>Dados do cadastro</h2>
            </div>
            <span className="required-note">* campos obrigatórios</span>
          </div>
          <section className="producer-form-section">
            <div className="producer-section-heading">
              <Building2 size={16} />
              <div>
                <h3>Identidade comercial</h3>
                <p>Como o produtor é identificado na operação.</p>
              </div>
            </div>
            <div className="producer-form-grid">
              <ProducerField
                label="Nome fantasia"
                required
                value={form.fantasy_name}
                onChange={update("fantasy_name")}
              />
              <ProducerField
                label="Razão social"
                required
                value={form.company_name}
                onChange={update("company_name")}
              />
              <ProducerField
                label="CNPJ"
                value={form.cnpj}
                onChange={update("cnpj")}
                placeholder="00.000.000/0000-00"
              />
              <ProducerField
                label="Nome do responsável"
                required
                value={form.contact_person}
                onChange={update("contact_person")}
              />
              <ProducerField
                label="Nome do proprietário"
                value={form.owner_name}
                onChange={update("owner_name")}
              />
              <ProducerField
                label="Website"
                type="url"
                value={form.website}
                onChange={update("website")}
                placeholder="https://"
              />
            </div>
          </section>
          <section className="producer-form-section">
            <div className="producer-section-heading">
              <Phone size={16} />
              <div>
                <h3>Contato e localização</h3>
                <p>Informações para falar com a equipe do produtor.</p>
              </div>
            </div>
            <div className="producer-form-grid">
              <ProducerField
                label="E-mail"
                type="email"
                value={form.email}
                onChange={update("email")}
              />
              <ProducerField
                label="Telefone comercial"
                value={form.commercial_phone}
                onChange={update("commercial_phone")}
              />
              <ProducerField
                label="Telefone do contato"
                value={form.contact_phone}
                onChange={update("contact_phone")}
              />
              <ProducerField label="Endereço" value={form.address} onChange={update("address")} />
              <ProducerField label="Cidade" required value={form.city} onChange={update("city")} />
              <ProducerField
                label="Estado / UF"
                required
                value={form.state}
                onChange={update("state")}
              />
              <ProducerField label="CEP" value={form.cep} onChange={update("cep")} />
            </div>
          </section>
          <section className="producer-form-section">
            <div className="producer-section-heading">
              <CreditCard size={16} />
              <div>
                <h3>Financeiro</h3>
                <p>Dados usados para pagamentos e acordos comerciais.</p>
              </div>
            </div>
            <div className="producer-form-grid">
              <ProducerField label="Banco" value={form.bank_name} onChange={update("bank_name")} />
              <ProducerField label="Agência" value={form.agency} onChange={update("agency")} />
              <ProducerField
                label="Conta"
                value={form.account_number}
                onChange={update("account_number")}
              />
              <ProducerField
                label="Tipo de conta / banco"
                value={form.bank_account}
                onChange={update("bank_account")}
              />
              <ProducerField label="UNK Pix" value={form.unk_pix} onChange={update("unk_pix")} />
              <ProducerField
                label="Comissão padrão (%)"
                type="number"
                value={form.default_commission_rate ?? ""}
                onChange={update("default_commission_rate")}
              />
            </div>
          </section>
          <section className="producer-form-section">
            <div className="producer-section-heading">
              <UserRound size={16} />
              <div>
                <h3>Observações internas</h3>
                <p>Notas visíveis apenas para a equipe administrativa.</p>
              </div>
            </div>
            <label className="producer-field">
              <span>Notas do administrador</span>
              <textarea
                value={form.admin_notes ?? ""}
                onChange={(event) => onChange("admin_notes", event.target.value)}
                rows={4}
              />
            </label>
          </section>
          <div className="producer-form-actions">
            <button type="button" className="profile-secondary" onClick={onCancel}>
              Cancelar
            </button>
            <button type="submit" className="primary-button" disabled={isSaving}>
              {isSaving ? (
                "Salvando..."
              ) : (
                <>
                  <Check size={15} /> Salvar alterações
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="producer-profile-content">
          <section className="producer-info-card">
            <div className="producer-card-heading">
              <div>
                <span className="eyebrow">VISÃO GERAL</span>
                <h2>Informações principais</h2>
              </div>
              <span className="producer-status">
                <span /> Cadastro ativo
              </span>
            </div>
            <div className="producer-data-grid">
              <ProducerDataItem
                icon={UserRound}
                label="Responsável"
                value={display(producer.contact_person)}
              />
              <ProducerDataItem icon={Mail} label="E-mail" value={display(producer.email)} />
              <ProducerDataItem
                icon={Phone}
                label="Telefone"
                value={display(producer.contact_phone || producer.commercial_phone)}
              />
              <ProducerDataItem icon={Building2} label="CNPJ" value={display(producer.cnpj)} />
              <ProducerDataItem
                icon={MapPin}
                label="Endereço"
                value={
                  [producer.address, producer.city, producer.state, producer.cep]
                    .filter(Boolean)
                    .join(" · ") || "Não informado"
                }
              />
              <ProducerDataItem icon={Globe} label="Website" value={display(producer.website)} />
            </div>
          </section>
          <div className="producer-profile-columns">
            <section className="producer-info-card">
              <div className="producer-card-heading">
                <div>
                  <span className="eyebrow">PAGAMENTOS</span>
                  <h2>Dados financeiros</h2>
                </div>
                <CreditCard size={18} />
              </div>
              <div className="producer-data-stack">
                <ProducerDataItem
                  icon={Building2}
                  label="Banco"
                  value={display(producer.bank_name)}
                />
                <ProducerDataItem
                  icon={CreditCard}
                  label="Agência e conta"
                  value={
                    [producer.agency, producer.account_number].filter(Boolean).join(" · ") ||
                    "Não informado"
                  }
                />
                <ProducerDataItem
                  icon={Check}
                  label="Comissão padrão"
                  value={`${producer.default_commission_rate ?? 0}%`}
                />
                <ProducerDataItem
                  icon={CreditCard}
                  label="UNK Pix"
                  value={display(producer.unk_pix)}
                />
              </div>
            </section>
            <section className="producer-info-card producer-notes-card">
              <div className="producer-card-heading">
                <div>
                  <span className="eyebrow">ANOTAÇÕES</span>
                  <h2>Notas internas</h2>
                </div>
              </div>
              <p>{display(producer.admin_notes, "Nenhuma observação interna foi adicionada.")}</p>
            </section>
          </div>
          <section className="producer-danger-zone">
            <div>
              <span className="eyebrow">ÁREA DE RISCO</span>
              <h3>Excluir este produtor</h3>
              <p>A exclusão remove o cadastro da base comercial e não pode ser desfeita.</p>
            </div>
            <button className="danger-button" onClick={onDelete}>
              <Trash2 size={15} /> Excluir cadastro
            </button>
          </section>
        </div>
      )}
      {showDeleteConfirm && (
        <div className="modal-backdrop">
          <div className="delete-modal">
            <div className="delete-modal-icon">
              <Trash2 size={20} />
            </div>
            <h2>Excluir {producer.fantasy_name}?</h2>
            <p>
              Essa ação removerá o cadastro da base comercial. Se houver registros relacionados, a
              exclusão poderá ser bloqueada pelo banco.
            </p>
            <div className="modal-actions">
              <button className="profile-secondary" onClick={onCancelDelete}>
                Cancelar
              </button>
              <button className="danger-button" onClick={onConfirmDelete} disabled={isDeleting}>
                {isDeleting ? "Excluindo..." : "Sim, excluir cadastro"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
