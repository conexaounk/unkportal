import type { FormEventHandler } from "react";
import { Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProfileForm, ProfileSettings } from "../lib/model";
import { SettingsField } from "./SettingsField";

export function ProfileSettingsPanel({
  profile,
  profileForm,
  isSaving,
  onChange,
  onSubmit,
}: {
  profile: ProfileSettings;
  profileForm: Omit<ProfileForm, "id">;
  isSaving: boolean;
  onChange: <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
}) {
  return (
    <form className="settings-card" onSubmit={onSubmit}>
      <div className="settings-card-heading">
        <div>
          <h2>Meu perfil</h2>
          <p>Atualize os dados usados no seu workspace.</p>
        </div>
        <button className="settings-save" disabled={isSaving}>
          <Check size={16} /> {isSaving ? "Salvando..." : "Salvar perfil"}
        </button>
      </div>
      <div className="settings-form-grid">
        <SettingsField label="Nome completo">
          <Input
            required
            value={profileForm.full_name}
            onChange={(event) => onChange("full_name", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="E-mail">
          <Input type="email" value={profile.email} readOnly />
        </SettingsField>
        <SettingsField label="Nome artístico">
          <Input
            value={profileForm.artist_name ?? ""}
            onChange={(event) => onChange("artist_name", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="Gênero musical">
          <Input
            value={profileForm.genre ?? ""}
            onChange={(event) => onChange("genre", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="Localização">
          <Input
            value={profileForm.location ?? ""}
            onChange={(event) => onChange("location", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="Data de nascimento">
          <Input
            type="date"
            value={profileForm.birth_date ?? ""}
            onChange={(event) => onChange("birth_date", event.target.value || null)}
          />
        </SettingsField>
        <SettingsField label="Telefone">
          <Input
            value={profileForm.phone ?? ""}
            onChange={(event) => onChange("phone", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="WhatsApp">
          <Input
            value={profileForm.whatsapp ?? ""}
            onChange={(event) => onChange("whatsapp", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="Chave Pix">
          <Input
            value={profileForm.pix_key ?? ""}
            onChange={(event) => onChange("pix_key", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="Valor base">
          <Input
            type="number"
            min="0"
            step="0.01"
            value={profileForm.base_price ?? ""}
            onChange={(event) =>
              onChange("base_price", event.target.value === "" ? null : Number(event.target.value))
            }
          />
        </SettingsField>
        <SettingsField label="Instagram">
          <Input
            type="url"
            value={profileForm.instagram_url ?? ""}
            onChange={(event) => onChange("instagram_url", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="YouTube">
          <Input
            type="url"
            value={profileForm.youtube_url ?? ""}
            onChange={(event) => onChange("youtube_url", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="Portfólio">
          <Input
            type="url"
            value={profileForm.portfolio_url ?? ""}
            onChange={(event) => onChange("portfolio_url", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="Avatar (URL)">
          <Input
            type="url"
            value={profileForm.avatar_url ?? ""}
            onChange={(event) => onChange("avatar_url", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="Início do programa">
          <Input
            type="date"
            value={profileForm.program_start ?? ""}
            onChange={(event) => onChange("program_start", event.target.value || null)}
          />
        </SettingsField>
        <SettingsField label="Objetivos">
          <Textarea
            rows={3}
            value={profileForm.goals ?? ""}
            onChange={(event) => onChange("goals", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="Bio">
          <Textarea
            rows={3}
            value={profileForm.bio ?? ""}
            onChange={(event) => onChange("bio", event.target.value)}
          />
        </SettingsField>
        <SettingsField label="Rider técnico">
          <Textarea
            rows={3}
            value={profileForm.rider_requirements ?? ""}
            onChange={(event) => onChange("rider_requirements", event.target.value)}
          />
        </SettingsField>
      </div>
    </form>
  );
}
