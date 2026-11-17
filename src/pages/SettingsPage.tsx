import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Building2, Check, Music2, Plus, UserRound, Upload } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../integrations/supabase/client";
import type { Tables } from "../integrations/supabase/types";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import {
  activateAudioConfig,
  getAllAudioConfigs,
  saveAudioConfig,
  uploadAudioFile,
  type AudioConfig,
} from "../services/audioConfigService";
import "./SettingsPage.css";

type CompanySettings = Tables<"company_settings">;
type ProfileSettings = Pick<
  Tables<"profiles">,
  | "id"
  | "full_name"
  | "email"
  | "artist_name"
  | "location"
  | "birth_date"
  | "pix_key"
  | "portfolio_url"
  | "instagram_url"
  | "youtube_url"
  | "avatar_url"
  | "phone"
  | "whatsapp"
  | "genre"
  | "base_price"
  | "rider_requirements"
  | "goals"
  | "program_start"
  | "bio"
  | "is_admin"
  | "role"
>;
type SettingsTab = "empresa" | "perfil" | "audio";

type ProfileForm = Omit<ProfileSettings, "id" | "is_admin" | "role" | "email">;
type CompanyForm = Omit<CompanySettings, "id" | "created_at" | "updated_at">;

const emptyCompany: CompanyForm = {
  company_name: "UNK Assessoria Musical",
  logo_url: null,
  cnpj: null,
  address: null,
  city: null,
  state: null,
  phone: null,
  email: null,
  website: null,
  default_commission_rate: 20,
  pix_key: null,
  bank_name: null,
  bank_account: null,
  whatsapp_number: null,
  instagram_url: null,
};

const emptyProfile: Omit<ProfileForm, "id"> = {
  full_name: "",
  artist_name: null,
  location: null,
  birth_date: null,
  pix_key: null,
  portfolio_url: null,
  instagram_url: null,
  youtube_url: null,
  avatar_url: null,
  phone: null,
  whatsapp: null,
  genre: null,
  base_price: null,
  rider_requirements: null,
  goals: null,
  program_start: null,
  bio: null,
};

const blankAudio: AudioConfig = {
  song_name: "",
  composer: "",
  audio_url: "",
  audio_duration: null,
  trim_start: 0,
  trim_end: 100,
  volume: 0.5,
  is_active: false,
};

function valueOrNull(value: string) {
  return value.trim() || null;
}

function SettingsField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="settings-field"><span>{label}</span>{children}</label>;
}

type AvatarCrop = { zoom: number; x: number; y: number };
type ImageDimensions = { width: number; height: number } | null;
const initialAvatarCrop: AvatarCrop = { zoom: 1, x: 0, y: 0 };
const maxAvatarSize = 6 * 1024 * 1024;
const allowedAvatarTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);

function getAvatarCropStyle(dimensions: ImageDimensions, crop: AvatarCrop) {
  if (!dimensions) {
    return {
      width: "100%",
      height: "100%",
      objectFit: "cover" as const,
      transform: `scale(${crop.zoom})`,
      objectPosition: `${50 + crop.x / 2}% ${50 + crop.y / 2}%`,
    };
  }

  const imageAspect = dimensions.width / dimensions.height;
  const width = Math.max(100, imageAspect * 100) * crop.zoom;
  const height = Math.max(100, (1 / imageAspect) * 100) * crop.zoom;
  return {
    position: "absolute" as const,
    width: `${width}%`,
    height: `${height}%`,
    maxWidth: "none",
    left: `${50 + ((100 - width) / 2) * crop.x / 100}%`,
    top: `${50 + ((100 - height) / 2) * crop.y / 100}%`,
    transform: "translate(-50%, -50%)",
    objectFit: "fill" as const,
  };
}

async function createCroppedAvatar(file: File, crop: AvatarCrop) {
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = sourceUrl;
    await image.decode();

    const baseWidth = Math.min(image.naturalWidth, image.naturalHeight);
    const cropWidth = baseWidth / crop.zoom;
    const sourceX = Math.max(0, Math.min(image.naturalWidth - cropWidth, (image.naturalWidth - cropWidth) / 2 * (1 + crop.x / 100)));
    const sourceY = Math.max(0, Math.min(image.naturalHeight - cropWidth, (image.naturalHeight - cropWidth) / 2 * (1 + crop.y / 100)));
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 800;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível ajustar a imagem.");
    context.drawImage(image, sourceX, sourceY, cropWidth, cropWidth, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Não foi possível preparar a imagem.")), "image/jpeg", 0.92);
    });
    return new File([blob], "avatar.jpg", { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

export default function SettingsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<SettingsTab>("perfil");
  const [profile, setProfile] = useState<ProfileSettings | null>(null);
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [companyForm, setCompanyForm] = useState<CompanyForm>(emptyCompany);
  const [profileForm, setProfileForm] = useState<Omit<ProfileForm, "id">>(emptyProfile);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarCrop, setAvatarCrop] = useState<AvatarCrop>(initialAvatarCrop);
  const [avatarDimensions, setAvatarDimensions] = useState<ImageDimensions>(null);
  const [audioConfigs, setAudioConfigs] = useState<AudioConfig[]>([]);
  const [audioDraft, setAudioDraft] = useState<AudioConfig>(blankAudio);
  const [editingAudioId, setEditingAudioId] = useState<string | null>(null);
  const [audioEditorOpen, setAudioEditorOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview("");
      setAvatarDimensions(null);
      return;
    }

    const previewUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [avatarFile]);

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      if (!user) {
        setError("Entre na sua conta para acessar as configurações.");
        setIsLoading(false);
        return;
      }

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, email, artist_name, location, birth_date, pix_key, portfolio_url, instagram_url, youtube_url, avatar_url, phone, whatsapp, genre, base_price, rider_requirements, goals, program_start, bio, is_admin, role")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;
      if (profileError || !profileData) {
        console.error("Não foi possível carregar o perfil:", profileError);
        setError("Não foi possível carregar o perfil. Confira o acesso à tabela profiles.");
        setIsLoading(false);
        return;
      }

      const admin = profileData.is_admin === true || profileData.role === "admin";
      setProfile(profileData);
      setProfileForm({
        full_name: profileData.full_name,
        artist_name: profileData.artist_name,
        location: profileData.location,
        birth_date: profileData.birth_date,
        pix_key: profileData.pix_key,
        portfolio_url: profileData.portfolio_url,
        instagram_url: profileData.instagram_url,
        youtube_url: profileData.youtube_url,
        avatar_url: profileData.avatar_url,
        phone: profileData.phone,
        whatsapp: profileData.whatsapp,
        genre: profileData.genre,
        base_price: profileData.base_price,
        rider_requirements: profileData.rider_requirements,
        goals: profileData.goals,
        program_start: profileData.program_start,
        bio: profileData.bio,
      });
      setIsAdmin(admin);

      if (admin) {
        const [companyResult, audioResult] = await Promise.all([
          supabase.from("company_settings").select("*").order("created_at", { ascending: true }).limit(1).maybeSingle(),
          getAllAudioConfigs(),
        ]);
        if (!active) return;
        if (companyResult.error) {
          console.error("Não foi possível carregar as configurações da empresa:", companyResult.error);
          setFeedback("Não foi possível carregar os dados da empresa. Verifique as políticas de acesso.");
        } else {
          setCompany(companyResult.data);
          setCompanyForm(companyResult.data ? {
            company_name: companyResult.data.company_name,
            logo_url: companyResult.data.logo_url,
            cnpj: companyResult.data.cnpj,
            address: companyResult.data.address,
            city: companyResult.data.city,
            state: companyResult.data.state,
            phone: companyResult.data.phone,
            email: companyResult.data.email,
            website: companyResult.data.website,
            default_commission_rate: companyResult.data.default_commission_rate,
            pix_key: companyResult.data.pix_key,
            bank_name: companyResult.data.bank_name,
            bank_account: companyResult.data.bank_account,
            whatsapp_number: companyResult.data.whatsapp_number,
            instagram_url: companyResult.data.instagram_url,
          } : emptyCompany);
        }
        setAudioConfigs(audioResult);
      }
      setIsLoading(false);
    }

    void loadSettings();
    return () => { active = false; };
  }, [user]);

  function updateCompany<K extends keyof CompanyForm>(key: K, value: CompanyForm[K]) {
    setCompanyForm((current) => ({ ...current, [key]: value }));
  }

  function updateProfile<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setProfileForm((current) => ({ ...current, [key]: value }));
  }

  function chooseAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!allowedAvatarTypes.has(file.type) || file.size > maxAvatarSize) {
      setFeedback("Escolha uma imagem JPG, PNG, WebP, AVIF ou GIF de até 6 MB.");
      return;
    }
    setFeedback("");
    setAvatarFile(file);
    setAvatarCrop(initialAvatarCrop);
    setAvatarDimensions(null);
  }

  async function saveCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAdmin || !user) return;
    setIsSaving(true);
    setFeedback("");
    const result = company
      ? await supabase.from("company_settings").update(companyForm).eq("id", company.id).select("*").maybeSingle()
      : await supabase.from("company_settings").insert(companyForm).select("*").single();
    if (result.error || !result.data) {
      console.error("Não foi possível salvar as configurações da empresa:", result.error);
      setFeedback("Não foi possível salvar. Verifique a política de acesso de company_settings.");
      setIsSaving(false);
      return;
    }
    setCompany(result.data);
    setFeedback("Dados da empresa salvos.");
    setIsSaving(false);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setIsSaving(true);
    setFeedback("");
    try {
      let avatarUrl = valueOrNull(profileForm.avatar_url || "");
      if (avatarFile) {
        const croppedAvatar = await createCroppedAvatar(avatarFile, avatarCrop);
        const path = `${user.id}/profile/avatar-${crypto.randomUUID()}.jpg`;
        const { error: uploadError } = await supabase.storage.from("avatars").upload(path, croppedAvatar, {
          cacheControl: "3600",
          contentType: "image/jpeg",
        });
        if (uploadError) throw uploadError;
        avatarUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      }

      const payload = {
        ...profileForm,
        artist_name: valueOrNull(profileForm.artist_name || ""),
        location: valueOrNull(profileForm.location || ""),
        pix_key: valueOrNull(profileForm.pix_key || ""),
        portfolio_url: valueOrNull(profileForm.portfolio_url || ""),
        instagram_url: valueOrNull(profileForm.instagram_url || ""),
        youtube_url: valueOrNull(profileForm.youtube_url || ""),
        avatar_url: avatarUrl,
        phone: valueOrNull(profileForm.phone || ""),
        whatsapp: valueOrNull(profileForm.whatsapp || ""),
        genre: valueOrNull(profileForm.genre || ""),
        rider_requirements: valueOrNull(profileForm.rider_requirements || ""),
        goals: valueOrNull(profileForm.goals || ""),
        bio: valueOrNull(profileForm.bio || ""),
        birth_date: profileForm.birth_date || null,
        program_start: profileForm.program_start || null,
        updated_at: new Date().toISOString(),
      };
      const { data, error: saveError } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", user.id)
        .select("id, full_name, email, artist_name, location, birth_date, pix_key, portfolio_url, instagram_url, youtube_url, avatar_url, phone, whatsapp, genre, base_price, rider_requirements, goals, program_start, bio, is_admin, role")
        .maybeSingle();
      if (saveError || !data) {
        console.error("Não foi possível salvar o perfil:", saveError);
        setFeedback("Não foi possível salvar o perfil. Confira as permissões de acesso.");
        return;
      }
      setProfile(data);
      setProfileForm((current) => ({ ...current, avatar_url: data.avatar_url }));
      setAvatarFile(null);
      setAvatarCrop(initialAvatarCrop);
      setFeedback("Perfil atualizado.");
    } catch (saveError) {
      console.error("Não foi possível salvar o perfil ou enviar o avatar:", saveError);
      setFeedback("Não foi possível salvar o perfil ou enviar a imagem. Tente novamente.");
    } finally {
      setIsSaving(false);
    }
  }

  function startAudioEditor(config?: AudioConfig) {
    setEditingAudioId(config?.id ?? null);
    setAudioDraft(config ? { ...config } : { ...blankAudio });
    setAudioEditorOpen(true);
  }

  async function uploadAudio(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      setFeedback("Selecione um arquivo de áudio.");
      event.target.value = "";
      return;
    }
    setIsUploading(true);
    const url = await uploadAudioFile(file, file.name);
    if (url) {
      setAudioDraft((current) => ({ ...current, audio_url: url }));
      setFeedback("Áudio enviado. Salve a configuração para aplicar.");
    } else {
      setFeedback("Não foi possível enviar o áudio. Confira as permissões do bucket login-music.");
    }
    setIsUploading(false);
    event.target.value = "";
  }

  async function saveAudio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAdmin || !audioDraft.audio_url.trim()) return;
    setIsSaving(true);
    setFeedback("");
    const wantsActive = audioDraft.is_active ?? false;
    const saved = await saveAudioConfig({
      ...audioDraft,
      id: editingAudioId ?? undefined,
      volume: audioDraft.volume ?? 0.5,
      trim_start: audioDraft.trim_start ?? 0,
      trim_end: audioDraft.trim_end ?? 100,
      is_active: wantsActive,
    });
    if (!saved || (wantsActive && (!saved.id || !(await activateAudioConfig(saved.id))))) {
      setFeedback("Não foi possível salvar o áudio. Verifique as políticas de acesso.");
      setIsSaving(false);
      return;
    }
    setAudioConfigs(await getAllAudioConfigs());
    setAudioEditorOpen(false);
    setFeedback("Configuração de áudio salva.");
    setIsSaving(false);
  }

  async function setActiveAudio(configId: string) {
    setFeedback("");
    const success = await activateAudioConfig(configId);
    if (!success) {
      setFeedback("Não foi possível ativar este áudio. Confira as permissões de acesso.");
      return;
    }
    setAudioConfigs(await getAllAudioConfigs());
    setFeedback("Áudio do login atualizado.");
  }

  if (isLoading) return <div className="settings-page"><p role="status">Carregando configurações...</p></div>;
  if (error) return <div className="settings-page"><div className="settings-alert" role="alert">{error}</div></div>;

  return <div className="settings-page">
    <header className="settings-header">
      <div><p className="settings-eyebrow">PREFERÊNCIAS DO WORKSPACE</p><h1>Configurações</h1><p>Gerencie seu perfil e as informações da UNK.</p></div>
    </header>

    <nav className="settings-tabs" aria-label="Seções das configurações">
      {isAdmin && <button className={tab === "empresa" ? "active" : ""} onClick={() => setTab("empresa")}><Building2 size={16} /> Empresa</button>}
      <button className={tab === "perfil" ? "active" : ""} onClick={() => setTab("perfil")}><UserRound size={16} /> Meu perfil</button>
      {isAdmin && <button className={tab === "audio" ? "active" : ""} onClick={() => setTab("audio")}><Music2 size={16} /> Áudio do login</button>}
    </nav>

    {feedback && <p className="settings-feedback" role="status">{feedback}</p>}

    {tab === "empresa" && isAdmin && <form className="settings-card" onSubmit={(event) => void saveCompany(event)}>
      <div className="settings-card-heading"><div><h2>Dados da empresa</h2><p>Informações institucionais e dados de pagamento.</p></div><button className="settings-save" disabled={isSaving}><Check size={16} /> {isSaving ? "Salvando..." : "Salvar alterações"}</button></div>
      <div className="settings-form-grid">
        <SettingsField label="Nome da empresa"><Input required value={companyForm.company_name ?? ""} onChange={(event) => updateCompany("company_name", event.target.value)} /></SettingsField>
        <SettingsField label="Logo (URL)"><Input type="url" value={companyForm.logo_url ?? ""} onChange={(event) => updateCompany("logo_url", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="CNPJ"><Input value={companyForm.cnpj ?? ""} onChange={(event) => updateCompany("cnpj", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="E-mail"><Input type="email" value={companyForm.email ?? ""} onChange={(event) => updateCompany("email", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="Telefone"><Input value={companyForm.phone ?? ""} onChange={(event) => updateCompany("phone", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="WhatsApp"><Input value={companyForm.whatsapp_number ?? ""} onChange={(event) => updateCompany("whatsapp_number", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="Site"><Input type="url" value={companyForm.website ?? ""} onChange={(event) => updateCompany("website", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="Endereço"><Input value={companyForm.address ?? ""} onChange={(event) => updateCompany("address", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="Cidade"><Input value={companyForm.city ?? ""} onChange={(event) => updateCompany("city", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="Estado"><Input value={companyForm.state ?? ""} onChange={(event) => updateCompany("state", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="Instagram"><Input type="url" value={companyForm.instagram_url ?? ""} onChange={(event) => updateCompany("instagram_url", valueOrNull(event.target.value))} /></SettingsField>
      </div>
      <h3 className="settings-subheading">Financeiro</h3>
      <div className="settings-form-grid">
        <SettingsField label="Comissão padrão (%)"><Input type="number" min="0" max="100" step="0.01" value={companyForm.default_commission_rate ?? 0} onChange={(event) => updateCompany("default_commission_rate", event.target.value === "" ? null : Number(event.target.value))} /></SettingsField>
        <SettingsField label="Chave Pix"><Input value={companyForm.pix_key ?? ""} onChange={(event) => updateCompany("pix_key", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="Banco"><Input value={companyForm.bank_name ?? ""} onChange={(event) => updateCompany("bank_name", valueOrNull(event.target.value))} /></SettingsField>
        <SettingsField label="Conta bancária"><Input value={companyForm.bank_account ?? ""} onChange={(event) => updateCompany("bank_account", valueOrNull(event.target.value))} /></SettingsField>
      </div>
    </form>}

    {tab === "perfil" && profile && <form className="settings-card" onSubmit={(event) => void saveProfile(event)}>
      <div className="settings-card-heading"><div><h2>Meu perfil</h2><p>Atualize os dados usados no seu workspace.</p></div><button className="settings-save" disabled={isSaving}><Check size={16} /> {isSaving ? "Salvando..." : "Salvar perfil"}</button></div>
      <div className="settings-form-grid">
        <SettingsField label="Nome completo"><Input required value={profileForm.full_name} onChange={(event) => updateProfile("full_name", event.target.value)} /></SettingsField>
        <SettingsField label="E-mail"><Input type="email" value={profile.email} readOnly /></SettingsField>
        <SettingsField label="Nome artístico"><Input value={profileForm.artist_name ?? ""} onChange={(event) => updateProfile("artist_name", event.target.value)} /></SettingsField>
        <SettingsField label="Gênero musical"><Input value={profileForm.genre ?? ""} onChange={(event) => updateProfile("genre", event.target.value)} /></SettingsField>
        <SettingsField label="Localização"><Input value={profileForm.location ?? ""} onChange={(event) => updateProfile("location", event.target.value)} /></SettingsField>
        <SettingsField label="Data de nascimento"><Input type="date" value={profileForm.birth_date ?? ""} onChange={(event) => updateProfile("birth_date", event.target.value || null)} /></SettingsField>
        <SettingsField label="Telefone"><Input value={profileForm.phone ?? ""} onChange={(event) => updateProfile("phone", event.target.value)} /></SettingsField>
        <SettingsField label="WhatsApp"><Input value={profileForm.whatsapp ?? ""} onChange={(event) => updateProfile("whatsapp", event.target.value)} /></SettingsField>
        <SettingsField label="Chave Pix"><Input value={profileForm.pix_key ?? ""} onChange={(event) => updateProfile("pix_key", event.target.value)} /></SettingsField>
        <SettingsField label="Valor base"><Input type="number" min="0" step="0.01" value={profileForm.base_price ?? ""} onChange={(event) => updateProfile("base_price", event.target.value === "" ? null : Number(event.target.value))} /></SettingsField>
        <SettingsField label="Instagram"><Input type="url" value={profileForm.instagram_url ?? ""} onChange={(event) => updateProfile("instagram_url", event.target.value)} /></SettingsField>
        <SettingsField label="YouTube"><Input type="url" value={profileForm.youtube_url ?? ""} onChange={(event) => updateProfile("youtube_url", event.target.value)} /></SettingsField>
        <SettingsField label="Portfólio"><Input type="url" value={profileForm.portfolio_url ?? ""} onChange={(event) => updateProfile("portfolio_url", event.target.value)} /></SettingsField>
        <div className="settings-field settings-avatar-field">
          <span>Foto do perfil</span>
          <div className="settings-avatar-editor">
            <div className="settings-avatar-preview">
              <img
                src={avatarPreview || profileForm.avatar_url || "/vinill.png"}
                alt="Prévia da foto do perfil"
                style={avatarFile ? getAvatarCropStyle(avatarDimensions, avatarCrop) : undefined}
                onLoad={(event) => avatarFile && setAvatarDimensions({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
              />
            </div>
            <div className="settings-avatar-controls">
              <label className="settings-secondary settings-avatar-upload" htmlFor="profile-avatar-file"><Upload size={15} /> Escolher imagem</label>
              <input id="profile-avatar-file" className="settings-avatar-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" onChange={chooseAvatar} />
              <span className="settings-avatar-hint">JPG, PNG, WebP, AVIF ou GIF · até 6 MB</span>
              {avatarFile && <>
                <label className="settings-crop-control">Zoom <input type="range" min="1" max="3" step="0.01" value={avatarCrop.zoom} onChange={(event) => setAvatarCrop((current) => ({ ...current, zoom: Number(event.target.value) }))} /></label>
                <label className="settings-crop-control">Horizontal <input type="range" min="-100" max="100" value={avatarCrop.x} onChange={(event) => setAvatarCrop((current) => ({ ...current, x: Number(event.target.value) }))} /></label>
                <label className="settings-crop-control">Vertical <input type="range" min="-100" max="100" value={avatarCrop.y} onChange={(event) => setAvatarCrop((current) => ({ ...current, y: Number(event.target.value) }))} /></label>
              </>}
            </div>
          </div>
        </div>
        <SettingsField label="Início do programa"><Input type="date" value={profileForm.program_start ?? ""} onChange={(event) => updateProfile("program_start", event.target.value || null)} /></SettingsField>
        <SettingsField label="Objetivos"><Textarea rows={3} value={profileForm.goals ?? ""} onChange={(event) => updateProfile("goals", event.target.value)} /></SettingsField>
        <SettingsField label="Bio"><Textarea rows={3} value={profileForm.bio ?? ""} onChange={(event) => updateProfile("bio", event.target.value)} /></SettingsField>
        <SettingsField label="Rider técnico"><Textarea rows={3} value={profileForm.rider_requirements ?? ""} onChange={(event) => updateProfile("rider_requirements", event.target.value)} /></SettingsField>
      </div>
    </form>}

    {tab === "audio" && isAdmin && <section className="settings-card">
      <div className="settings-card-heading"><div><h2>Áudio do login</h2><p>Escolha a faixa exibida na página de acesso.</p></div><button className="settings-secondary" onClick={() => startAudioEditor()}><Plus size={16} /> Adicionar faixa</button></div>
      {audioConfigs.length ? <div className="audio-config-list">{audioConfigs.map((config) => <article className={`audio-config-row ${config.is_active ? "active" : ""}`} key={config.id}>
        <div className="audio-config-icon"><Music2 size={18} /></div><div className="audio-config-copy"><strong>{config.song_name || "Faixa sem título"}</strong><span>{config.composer || "Compositor não informado"}</span>{config.is_active && <small>Áudio atual do login</small>}</div>
        <div className="audio-config-actions"><button className="settings-secondary" onClick={() => startAudioEditor(config)}>Editar</button>{!config.is_active && <button className="settings-secondary" onClick={() => void setActiveAudio(config.id!)}>Ativar</button>}</div>
      </article>)}</div> : <div className="settings-empty">Nenhuma faixa cadastrada. Adicione uma faixa para configurar o áudio da tela de login.</div>}
      {audioEditorOpen && <form className="audio-editor" onSubmit={(event) => void saveAudio(event)}>
        <div className="settings-card-heading"><div><h3>{editingAudioId ? "Editar faixa" : "Nova faixa"}</h3><p>O arquivo enviado precisa estar acessível pelo bucket login-music.</p></div><button type="button" className="settings-text-button" onClick={() => setAudioEditorOpen(false)}>Cancelar</button></div>
        <div className="settings-form-grid">
          <SettingsField label="Nome da faixa"><Input required value={audioDraft.song_name} onChange={(event) => setAudioDraft((current) => ({ ...current, song_name: event.target.value }))} /></SettingsField>
          <SettingsField label="Artista / compositor"><Input value={audioDraft.composer} onChange={(event) => setAudioDraft((current) => ({ ...current, composer: event.target.value }))} /></SettingsField>
          <SettingsField label="URL do áudio"><Input required type="url" value={audioDraft.audio_url} onChange={(event) => setAudioDraft((current) => ({ ...current, audio_url: event.target.value }))} /></SettingsField>
          <SettingsField label="Volume (0–1)"><Input type="number" min="0" max="1" step="0.01" value={audioDraft.volume ?? 0.5} onChange={(event) => setAudioDraft((current) => ({ ...current, volume: Number(event.target.value) }))} /></SettingsField>
          <SettingsField label="Duração (segundos)"><Input type="number" min="0" step="0.1" value={audioDraft.audio_duration ?? ""} onChange={(event) => setAudioDraft((current) => ({ ...current, audio_duration: event.target.value === "" ? null : Number(event.target.value) }))} /></SettingsField>
          <SettingsField label="Início do trecho (%)"><Input type="number" min="0" max="100" step="0.1" value={audioDraft.trim_start ?? 0} onChange={(event) => setAudioDraft((current) => ({ ...current, trim_start: Number(event.target.value) }))} /></SettingsField>
          <SettingsField label="Fim do trecho (%)"><Input type="number" min="0" max="100" step="0.1" value={audioDraft.trim_end ?? 100} onChange={(event) => setAudioDraft((current) => ({ ...current, trim_end: Number(event.target.value) }))} /></SettingsField>
          <SettingsField label="Enviar arquivo"><span className="audio-upload-control"><Upload size={16} /><span>{isUploading ? "Enviando..." : "Selecionar arquivo de áudio"}</span><input type="file" accept="audio/*" disabled={isUploading} onChange={(event) => void uploadAudio(event)} /></span></SettingsField>
        </div>
        {audioDraft.audio_url && <audio className="audio-preview" controls src={audioDraft.audio_url} />}
        <div className="audio-editor-footer"><label className="audio-active-toggle"><input type="checkbox" checked={audioDraft.is_active ?? false} onChange={(event) => setAudioDraft((current) => ({ ...current, is_active: event.target.checked }))} /> Ativar após salvar</label><button className="settings-save" disabled={isSaving || isUploading}><Check size={16} /> {isSaving ? "Salvando..." : "Salvar faixa"}</button></div>
      </form>}
    </section>}
  </div>;
}
