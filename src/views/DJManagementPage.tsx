import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Plus,
  Search,
  Share2,
  Upload,
  X,
} from "lucide-react";
import { images } from "../data/workspaceData";
import type { DjEvent, DjMedia, DjRecord } from "../types/dj";
import { useAuth } from "../contexts/auth";
import { supabase } from "../integrations/supabase/client";
import { getDJSlug } from "../lib/storage-utils";

type DjForm = {
  artist_name: string;
  full_name: string;
  genre: string;
  email: string;
  whatsapp: string;
  location: string;
  birth_date: string;
  cpf: string;
  pix_key: string;
  portfolio_url: string;
  instagram_url: string;
  youtube_url: string;
  tiktok_url: string;
  soundcloud_url: string;
  branding_url: string;
  base_price: string;
  is_active: boolean;
  unkash_enabled: boolean;
};

const emptyDjForm: DjForm = {
  artist_name: "",
  full_name: "",
  genre: "",
  email: "",
  whatsapp: "",
  location: "",
  birth_date: "",
  cpf: "",
  pix_key: "",
  portfolio_url: "",
  instagram_url: "",
  youtube_url: "",
  tiktok_url: "",
  soundcloud_url: "",
  branding_url: "",
  base_price: "",
  is_active: true,
  unkash_enabled: false,
};

const djSelectFields =
  "id, artist_name, full_name, genre, email, whatsapp, location, birth_date, cpf, pix_key, portfolio_url, instagram_url, youtube_url, tiktok_url, soundcloud_url, branding_url, base_price, avatar_url, background_image_url, is_active, unkash_enabled, created_at";
const maxImageSize = 6 * 1024 * 1024;
const avatarAspectRatio = 1;
const backgroundAspectRatio = 16 / 9;
type ImageCrop = { zoom: number; x: number; y: number };
type ImageDimensions = { width: number; height: number } | null;
const initialImageCrop: ImageCrop = { zoom: 1, x: 0, y: 0 };
const imageExtensions = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
  ["image/gif", "gif"],
]);

const emptyEventForm = { event_name: "", event_date: "", location: "", fee: "" };

function getDjName(dj: DjRecord) {
  return dj.artist_name || dj.full_name;
}

function getStatusLabel(status: string | null) {
  if (!status) return "Agendado";
  const labels: Record<string, string> = {
    confirmed: "Confirmado",
    pending: "Pendente",
    completed: "Concluído",
    cancelled: "Cancelado",
  };
  return labels[status] || status;
}

function getCropImageStyle(dimensions: ImageDimensions, crop: ImageCrop, aspectRatio: number) {
  if (!dimensions)
    return {
      width: "100%",
      height: "100%",
      objectFit: "cover" as const,
      transform: `scale(${crop.zoom})`,
      objectPosition: `${50 + crop.x / 2}% ${50 + crop.y / 2}%`,
    };

  const imageAspect = dimensions.width / dimensions.height;
  const width = Math.max(100, (imageAspect / aspectRatio) * 100) * crop.zoom;
  const height = Math.max(100, (aspectRatio / imageAspect) * 100) * crop.zoom;
  return {
    position: "absolute" as const,
    width: `${width}%`,
    height: `${height}%`,
    maxWidth: "none",
    left: `${50 + (((100 - width) / 2) * crop.x) / 100}%`,
    top: `${50 + (((100 - height) / 2) * crop.y) / 100}%`,
    transform: "translate(-50%, -50%)",
    objectFit: "fill" as const,
  };
}

async function createCroppedImage(file: File, crop: ImageCrop, aspectRatio: number) {
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = sourceUrl;
    await image.decode();

    const baseWidth = Math.min(image.naturalWidth, image.naturalHeight * aspectRatio);
    const baseHeight = baseWidth / aspectRatio;
    const cropWidth = baseWidth / crop.zoom;
    const cropHeight = baseHeight / crop.zoom;
    const sourceX = Math.max(
      0,
      Math.min(
        image.naturalWidth - cropWidth,
        ((image.naturalWidth - cropWidth) / 2) * (1 + crop.x / 100),
      ),
    );
    const sourceY = Math.max(
      0,
      Math.min(
        image.naturalHeight - cropHeight,
        ((image.naturalHeight - cropHeight) / 2) * (1 + crop.y / 100),
      ),
    );
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = Math.round(canvas.width / aspectRatio);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível ajustar a imagem.");
    context.drawImage(
      image,
      sourceX,
      sourceY,
      cropWidth,
      cropHeight,
      0,
      0,
      canvas.width,
      canvas.height,
    );

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result ? resolve(result) : reject(new Error("Não foi possível preparar a imagem.")),
        "image/jpeg",
        0.92,
      );
    });
    return new File([blob], `${file.name.replace(/\\.[^.]+$/, "")}-cortada.jpg`, {
      type: "image/jpeg",
    });
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

async function uploadDjImage(bucket: "avatars" | "backgrounds", file: File, djName: string) {
  const extension = imageExtensions.get(file.type);
  if (!extension || file.size > maxImageSize) throw new Error("Imagem inválida.");

  const path = `${getDJSlug(djName)}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
  });
  if (error) throw error;

  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export default function DJManagementPage({ initialDjId }: { initialDjId?: string | null }) {
  const { user } = useAuth();
  const [djs, setDjs] = useState<DjRecord[]>([]);
  const [selectedDj, setSelectedDj] = useState<DjRecord | null>(null);
  const [tab, setTab] = useState<"overview" | "media" | "agenda" | "share">("overview");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDjId, setEditingDjId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyDjForm);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [backgroundFile, setBackgroundFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [backgroundPreview, setBackgroundPreview] = useState("");
  const [avatarCrop, setAvatarCrop] = useState<ImageCrop>(initialImageCrop);
  const [backgroundCrop, setBackgroundCrop] = useState<ImageCrop>(initialImageCrop);
  const [avatarDimensions, setAvatarDimensions] = useState<ImageDimensions>(null);
  const [backgroundDimensions, setBackgroundDimensions] = useState<ImageDimensions>(null);
  const [isSavingDj, setIsSavingDj] = useState(false);
  const [events, setEvents] = useState<DjEvent[]>([]);
  const [media, setMedia] = useState<DjMedia[]>([]);
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(
    () => () => {
      if (avatarPreview.startsWith("blob:")) URL.revokeObjectURL(avatarPreview);
    },
    [avatarPreview],
  );

  useEffect(
    () => () => {
      if (backgroundPreview.startsWith("blob:")) URL.revokeObjectURL(backgroundPreview);
    },
    [backgroundPreview],
  );

  useEffect(() => {
    let active = true;

    async function loadDjs() {
      const { data, error } = await supabase
        .from("djs")
        .select(djSelectFields)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) {
        console.error("Não foi possível carregar os DJs:", error);
        setFeedback({ text: "Não foi possível carregar os DJs.", error: true });
        setIsLoading(false);
        return;
      }

      const records = data ?? [];
      setDjs(records);
      setSelectedDj(records.find((dj) => dj.id === initialDjId) ?? records[0] ?? null);
      setIsLoading(false);
    }

    void loadDjs();
    return () => {
      active = false;
    };
  }, [initialDjId]);

  useEffect(() => {
    let active = true;
    setEvents([]);
    setMedia([]);
    setShareUrl("");
    if (!selectedDj) return;
    const djId = selectedDj.id;

    async function loadDjDetails() {
      const [eventResult, associationResult, mediaResult] = await Promise.all([
        supabase
          .from("admin_events")
          .select("id, event_name, event_date, location, cache_value, status")
          .eq("dj_id", djId)
          .order("event_date"),
        supabase.from("event_djs").select("event_id, fee, cache_value").eq("dj_id", djId),
        supabase
          .from("dj_media")
          .select("*")
          .eq("dj_id", djId)
          .order("created_at", { ascending: false }),
      ]);

      if (!active) return;
      const failedResult = [eventResult, associationResult, mediaResult].find(
        (result) => result.error,
      );
      if (failedResult?.error) {
        console.error("Não foi possível carregar os dados do DJ:", failedResult.error);
        setFeedback({ text: "Não foi possível carregar a agenda e as mídias do DJ.", error: true });
        return;
      }

      const directEvents = eventResult.data ?? [];
      const directEventIds = new Set(directEvents.map((event) => event.id));
      const linkedEventIds = [
        ...new Set(
          (associationResult.data ?? [])
            .map((association) => association.event_id)
            .filter((eventId) => !directEventIds.has(eventId)),
        ),
      ];
      let linkedEvents: DjEvent[] = [];
      if (linkedEventIds.length) {
        const { data, error } = await supabase
          .from("admin_events")
          .select("id, event_name, event_date, location, cache_value, status")
          .in("id", linkedEventIds)
          .order("event_date");
        if (error) {
          console.error("Não foi possível carregar os eventos associados ao DJ:", error);
          setFeedback({ text: "Não foi possível carregar a agenda do DJ.", error: true });
          return;
        }
        linkedEvents = data ?? [];
      }
      if (!active) return;

      const associationByEventId = new Map(
        (associationResult.data ?? []).map((association) => [association.event_id, association]),
      );
      const combinedEvents = [...directEvents, ...linkedEvents].map((event) => {
        const association = associationByEventId.get(event.id);
        return {
          ...event,
          cache_value: event.cache_value ?? association?.cache_value ?? association?.fee ?? null,
        };
      });

      setEvents(combinedEvents);
      setMedia(mediaResult.data ?? []);
    }

    void loadDjDetails();
    return () => {
      active = false;
    };
  }, [selectedDj]);

  function openCreateForm() {
    setEditingDjId(null);
    setForm(emptyDjForm);
    setAvatarFile(null);
    setBackgroundFile(null);
    setAvatarPreview("");
    setBackgroundPreview("");
    setAvatarCrop(initialImageCrop);
    setBackgroundCrop(initialImageCrop);
    setAvatarDimensions(null);
    setBackgroundDimensions(null);
    setFeedback(null);
    setIsFormOpen(true);
  }

  function openEditForm() {
    if (!selectedDj) return;
    setEditingDjId(selectedDj.id);
    setForm({
      artist_name: selectedDj.artist_name ?? "",
      full_name: selectedDj.full_name,
      genre: selectedDj.genre ?? "",
      email: selectedDj.email,
      whatsapp: selectedDj.whatsapp === null ? "" : String(selectedDj.whatsapp),
      location: selectedDj.location ?? "",
      birth_date: selectedDj.birth_date ?? "",
      cpf: selectedDj.cpf ?? "",
      pix_key: selectedDj.pix_key ?? "",
      portfolio_url: selectedDj.portfolio_url ?? "",
      instagram_url: selectedDj.instagram_url ?? "",
      youtube_url: selectedDj.youtube_url ?? "",
      tiktok_url: selectedDj.tiktok_url ?? "",
      soundcloud_url: selectedDj.soundcloud_url ?? "",
      branding_url: selectedDj.branding_url ?? "",
      base_price: selectedDj.base_price === null ? "" : String(selectedDj.base_price),
      is_active: selectedDj.is_active ?? true,
      unkash_enabled: selectedDj.unkash_enabled ?? false,
    });
    setAvatarFile(null);
    setBackgroundFile(null);
    setAvatarPreview(selectedDj.avatar_url ?? "");
    setBackgroundPreview(selectedDj.background_image_url ?? "");
    setAvatarCrop(initialImageCrop);
    setBackgroundCrop(initialImageCrop);
    setAvatarDimensions(null);
    setBackgroundDimensions(null);
    setFeedback(null);
    setIsFormOpen(true);
  }

  function handleDjImageChange(
    event: ChangeEvent<HTMLInputElement>,
    target: "avatar" | "background",
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (!imageExtensions.has(file.type) || file.size > maxImageSize) {
      setFeedback({ text: "Use uma imagem JPG, PNG, WEBP, AVIF ou GIF de até 6 MB.", error: true });
      return;
    }

    const preview = URL.createObjectURL(file);
    if (target === "avatar") {
      setAvatarFile(file);
      setAvatarPreview(preview);
      setAvatarCrop(initialImageCrop);
      setAvatarDimensions(null);
    } else {
      setBackgroundFile(file);
      setBackgroundPreview(preview);
      setBackgroundCrop(initialImageCrop);
      setBackgroundDimensions(null);
    }
    setFeedback(null);
  }

  async function saveDj(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSavingDj(true);
    const digits = form.whatsapp.replace(/\D/g, "");

    try {
      const djName = form.artist_name.trim() || form.full_name.trim();
      const [croppedAvatar, croppedBackground] = await Promise.all([
        avatarFile ? createCroppedImage(avatarFile, avatarCrop, avatarAspectRatio) : null,
        backgroundFile
          ? createCroppedImage(backgroundFile, backgroundCrop, backgroundAspectRatio)
          : null,
      ]);
      const [avatarUrl, backgroundImageUrl] = await Promise.all([
        croppedAvatar
          ? uploadDjImage("avatars", croppedAvatar, djName)
          : Promise.resolve(editingDjId ? (selectedDj?.avatar_url ?? null) : null),
        croppedBackground
          ? uploadDjImage("backgrounds", croppedBackground, djName)
          : Promise.resolve(editingDjId ? (selectedDj?.background_image_url ?? null) : null),
      ]);
      const payload = {
        artist_name: form.artist_name.trim() || null,
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        genre: form.genre.trim() || null,
        whatsapp: digits ? Number(digits) : null,
        location: form.location.trim() || null,
        birth_date: form.birth_date || null,
        cpf: form.cpf.trim() || null,
        pix_key: form.pix_key.trim() || null,
        portfolio_url: form.portfolio_url.trim() || null,
        instagram_url: form.instagram_url.trim() || null,
        youtube_url: form.youtube_url.trim() || null,
        tiktok_url: form.tiktok_url.trim() || null,
        soundcloud_url: form.soundcloud_url.trim() || null,
        branding_url: form.branding_url.trim() || null,
        base_price: form.base_price ? Number(form.base_price) : null,
        is_active: form.is_active,
        unkash_enabled: form.unkash_enabled,
        avatar_url: avatarUrl,
        background_image_url: backgroundImageUrl,
      };
      const result = editingDjId
        ? await supabase
            .from("djs")
            .update(payload)
            .eq("id", editingDjId)
            .select(djSelectFields)
            .single()
        : await supabase.from("djs").insert(payload).select(djSelectFields).single();

      if (result.error) throw result.error;

      const savedDj = result.data;
      setDjs((current) =>
        editingDjId
          ? current.map((dj) => (dj.id === savedDj.id ? savedDj : dj))
          : [savedDj, ...current],
      );
      setSelectedDj(savedDj);
      setForm(emptyDjForm);
      setAvatarFile(null);
      setBackgroundFile(null);
      setAvatarPreview("");
      setBackgroundPreview("");
      setAvatarCrop(initialImageCrop);
      setBackgroundCrop(initialImageCrop);
      setIsFormOpen(false);
      setTab("overview");
      setFeedback({
        text: editingDjId ? "Cadastro atualizado." : "DJ cadastrado com sucesso.",
        error: false,
      });
      setEditingDjId(null);
    } catch (error) {
      console.error("Não foi possível salvar o cadastro do DJ:", error);
      setFeedback({
        text: "Não foi possível salvar. Confira o e-mail e as permissões dos buckets de imagens.",
        error: true,
      });
    } finally {
      setIsSavingDj(false);
    }
  }

  async function addEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedDj || !user) {
      setFeedback({ text: "Entre na sua conta para adicionar eventos.", error: true });
      return;
    }

    const { data, error } = await supabase
      .from("admin_events")
      .insert({
        user_id: user.id,
        dj_id: selectedDj.id,
        event_name: eventForm.event_name.trim(),
        title: eventForm.event_name.trim(),
        event_date: eventForm.event_date,
        location: eventForm.location.trim() || null,
        cache_value: eventForm.fee ? Number(eventForm.fee) : null,
      })
      .select("id, event_name, event_date, location, cache_value, status")
      .single();

    if (error) {
      console.error("Não foi possível adicionar o evento:", error);
      setFeedback({ text: "Não foi possível adicionar o evento à agenda.", error: true });
      return;
    }

    setEvents((current) =>
      [...current, data].sort((a, b) => a.event_date.localeCompare(b.event_date)),
    );
    setEventForm(emptyEventForm);
    setFeedback({ text: "Evento adicionado à agenda.", error: false });
  }

  async function uploadMedia(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !selectedDj) return;

    const path = `${selectedDj.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
    const { error: uploadError } = await supabase.storage.from("dj-presskit").upload(path, file);
    if (uploadError) {
      console.error("Não foi possível enviar a mídia:", uploadError);
      setFeedback({ text: "Não foi possível enviar esse arquivo.", error: true });
      return;
    }

    const { data: publicData } = supabase.storage.from("dj-presskit").getPublicUrl(path);
    const fileType = file.type.startsWith("image/")
      ? "image"
      : file.type.startsWith("video/")
        ? "video"
        : "document";
    const category =
      fileType === "image" ? "presskit" : fileType === "video" ? "performance" : "other";
    const { data, error } = await supabase
      .from("dj_media")
      .insert({
        dj_id: selectedDj.id,
        file_name: file.name,
        file_url: publicData.publicUrl,
        file_type: fileType,
        category,
        file_size: file.size,
      })
      .select("*")
      .single();

    if (error) {
      console.error("Não foi possível registrar a mídia:", error);
      setFeedback({
        text: "Arquivo enviado, mas não foi possível registrar a mídia.",
        error: true,
      });
      return;
    }

    setMedia((current) => [data, ...current]);
    setFeedback({ text: "Mídia adicionada ao presskit.", error: false });
  }

  async function createShareLink() {
    if (!selectedDj || !user) {
      setFeedback({ text: "Entre na sua conta para gerar um link público.", error: true });
      return;
    }

    const token = crypto.randomUUID().replace(/-/g, "");
    const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
    const tokenHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const passwordHash = Array.from(new Uint8Array(tokenHash), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    const { error } = await supabase.from("shared_media_links").insert({
      dj_id: selectedDj.id,
      user_id: user.id,
      share_token: token,
      expires_at: expiresAt,
      duration_days: 7,
      password_hash: passwordHash,
    });

    if (error) {
      console.error("Não foi possível gerar o link do presskit:", error);
      setFeedback({ text: "Não foi possível gerar o link público.", error: true });
      return;
    }

    setShareUrl(`${window.location.origin}/presskit/${token}`);
    setCopied(false);
    setFeedback({ text: "Link público gerado e válido por 7 dias.", error: false });
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch (error) {
      console.error("Não foi possível copiar o link:", error);
      setFeedback({
        text: "Não foi possível copiar o link para a área de transferência.",
        error: true,
      });
    }
  }

  const visibleDjs = djs.filter((dj) =>
    `${getDjName(dj)} ${dj.genre ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  );
  const formatMoney = (value: number | null) =>
    value ? `R$ ${value.toLocaleString("pt-BR")}` : "Não informado";
  const formatDate = (value: string) =>
    new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

  return (
    <div className="dj-management-page">
      <section className="management-header">
        <div>
          <p className="eyebrow">WORKSPACE · ROSTER</p>
          <h1>DJs</h1>
          <p className="page-subtitle">
            Cadastre talentos, cuide do presskit e mantenha cada show no lugar certo.
          </p>
        </div>
        <button className="primary-button" onClick={openCreateForm}>
          <Plus size={17} /> Cadastrar DJ
        </button>
      </section>
      {feedback && (
        <div
          className="inline-success"
          role={feedback.error ? "alert" : "status"}
          style={feedback.error ? { color: "#ff8b8b" } : undefined}
        >
          {feedback.error ? <X size={15} /> : <Check size={15} />} {feedback.text}
        </div>
      )}
      <div className="dj-layout">
        <aside className="dj-roster-panel">
          <div className="roster-top">
            <div>
              <span className="eyebrow">ROSTER UNK</span>
              <strong>{djs.length} talentos</strong>
            </div>
            <button className="icon-button" onClick={openCreateForm} aria-label="Cadastrar DJ">
              <Plus size={16} />
            </button>
          </div>
          <div className="inline-search dj-search">
            <Search size={15} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar DJ"
            />
          </div>
          {isLoading ? (
            <p role="status">Carregando roster...</p>
          ) : (
            <div className="dj-roster-list">
              {visibleDjs.map((dj) => (
                <button
                  key={dj.id}
                  className={`dj-roster-item ${selectedDj?.id === dj.id ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedDj(dj);
                    setTab("overview");
                  }}
                >
                  <div className="dj-avatar">
                    <img src={dj.avatar_url || images.djFour} alt={getDjName(dj)} />
                  </div>
                  <div>
                    <strong>{getDjName(dj)}</strong>
                    <span>{dj.genre || "Gênero não informado"}</span>
                  </div>
                  <span className="roster-status" />
                </button>
              ))}
              {visibleDjs.length === 0 && (
                <div className="dj-empty">
                  <strong>Nenhum DJ encontrado</strong>
                </div>
              )}
            </div>
          )}
        </aside>
        <section className="dj-detail-panel">
          {selectedDj ? (
            <>
              <div className="dj-profile-hero">
                <div className="dj-profile-image">
                  <img src={selectedDj.avatar_url || images.djFour} alt={getDjName(selectedDj)} />
                </div>
                <div className="dj-profile-copy">
                  <span className="hero-kicker">
                    <span className="live-dot" />{" "}
                    {selectedDj.is_active ? "ATIVO NO ROSTER" : "INATIVO"}
                  </span>
                  <h2>{getDjName(selectedDj)}</h2>
                  <p>
                    {selectedDj.genre || "Artista UNK"} ·{" "}
                    {selectedDj.location || "Localização não informada"}
                  </p>
                  <div className="dj-profile-actions">
                    <button className="light-button" onClick={() => setTab("share")}>
                      <Share2 size={15} /> Compartilhar presskit
                    </button>
                    <button className="profile-secondary" onClick={openEditForm}>
                      Editar cadastro
                    </button>
                  </div>
                </div>
                <div className="dj-price">
                  <span>cachê base</span>
                  <strong>{formatMoney(selectedDj.base_price)}</strong>
                </div>
              </div>
              <div className="dj-tabs">
                {(["overview", "media", "agenda", "share"] as const).map((value) => {
                  const labels = {
                    overview: "Visão geral",
                    media: "Mídias",
                    agenda: "Agenda",
                    share: "Link público",
                  };
                  return (
                    <button
                      key={value}
                      className={tab === value ? "active" : ""}
                      onClick={() => setTab(value)}
                    >
                      {labels[value]}
                    </button>
                  );
                })}
              </div>
              {tab === "overview" && (
                <div className="dj-overview-grid">
                  <div className="dj-info-card">
                    <div className="section-heading compact">
                      <span>Informações profissionais</span>
                      <FileText size={16} />
                    </div>
                    <div className="info-grid">
                      <div>
                        <span>Nome completo</span>
                        <strong>{selectedDj.full_name || "—"}</strong>
                      </div>
                      <div>
                        <span>Contato</span>
                        <strong>{selectedDj.whatsapp ?? selectedDj.email}</strong>
                      </div>
                      <div>
                        <span>E-mail</span>
                        <strong>{selectedDj.email}</strong>
                      </div>
                      <div>
                        <span>Base de trabalho</span>
                        <strong>{selectedDj.location || "—"}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="dj-next-card">
                    <span className="eyebrow">PRÓXIMA AÇÃO</span>
                    <h3>Complete o presskit de {getDjName(selectedDj)}</h3>
                    <p>
                      Adicione fotos, logo e backdrop para deixar o material pronto para produtores.
                    </p>
                    <button className="text-button" onClick={() => setTab("media")}>
                      Gerenciar mídias <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              )}
              {tab === "media" && (
                <div className="dj-media-content">
                  <div className="media-toolbar">
                    <div>
                      <h3>Presskit e materiais</h3>
                      <p>{media.length} arquivos cadastrados · imagens, vídeos e documentos</p>
                    </div>
                    <label className="upload-button">
                      <Upload size={15} /> Enviar mídia
                      <input
                        type="file"
                        accept="image/*,video/*,.pdf,.zip"
                        onChange={uploadMedia}
                      />
                    </label>
                  </div>
                  {media.length ? (
                    <div className="dj-media-grid">
                      {media.map((item) => (
                        <div className="dj-media-card" key={item.id}>
                          {item.file_type === "image" ? (
                            <img src={item.file_url} alt={item.file_name} />
                          ) : (
                            <div className="media-file-icon">
                              <FileText size={24} />
                            </div>
                          )}
                          <div>
                            <strong>{item.file_name}</strong>
                            <span>{item.category}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="dj-empty">
                      <ImageIcon size={25} />
                      <strong>Seu presskit começa aqui</strong>
                      <span>Envie fotos, logos, vídeos e materiais do DJ.</span>
                      <label className="text-button">
                        Escolher primeiro arquivo <Upload size={14} />
                        <input
                          type="file"
                          accept="image/*,video/*,.pdf,.zip"
                          onChange={uploadMedia}
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}
              {tab === "agenda" && (
                <div className="dj-agenda-content">
                  <div className="media-toolbar">
                    <div>
                      <h3>Agenda de {getDjName(selectedDj)}</h3>
                      <p>Shows cadastrados no workspace.</p>
                    </div>
                    <CalendarPlus size={21} className="accent-icon" />
                  </div>
                  <form className="event-form" onSubmit={addEvent}>
                    <input
                      required
                      placeholder="Nome do evento"
                      value={eventForm.event_name}
                      onChange={(event) =>
                        setEventForm({ ...eventForm, event_name: event.target.value })
                      }
                    />
                    <input
                      required
                      type="date"
                      value={eventForm.event_date}
                      onChange={(event) =>
                        setEventForm({ ...eventForm, event_date: event.target.value })
                      }
                    />
                    <input
                      placeholder="Local"
                      value={eventForm.location}
                      onChange={(event) =>
                        setEventForm({ ...eventForm, location: event.target.value })
                      }
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Cachê"
                      value={eventForm.fee}
                      onChange={(event) => setEventForm({ ...eventForm, fee: event.target.value })}
                    />
                    <button className="primary-button" type="submit">
                      <Plus size={15} /> Adicionar
                    </button>
                  </form>
                  <div className="dj-event-list">
                    {events.length ? (
                      events.map((item) => (
                        <div className="dj-event-item" key={item.id}>
                          <div className="event-date-large">
                            <strong>{formatDate(item.event_date).split(" ")[0]}</strong>
                            <span>{formatDate(item.event_date).split(" ")[1]}</span>
                          </div>
                          <div>
                            <strong>{item.event_name}</strong>
                            <span>{item.location || "Local a confirmar"}</span>
                          </div>
                          <div className="event-fee">
                            {formatMoney(item.cache_value)}
                            <small>{getStatusLabel(item.status)}</small>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="dj-empty">
                        <CalendarDays size={25} />
                        <strong>Agenda ainda vazia</strong>
                        <span>Cadastre o primeiro evento deste DJ.</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {tab === "share" && (
                <div className="share-panel">
                  <div className="share-icon">
                    <Share2 size={22} />
                  </div>
                  <h3>Presskit público</h3>
                  <p>
                    Crie um link temporário para produtores acessarem o material de{" "}
                    {getDjName(selectedDj)}.
                  </p>
                  <div className="share-options">
                    <span>
                      <Check size={14} /> Fotos e presskit
                    </span>
                    <span>
                      <Check size={14} /> Link com validade de 7 dias
                    </span>
                  </div>
                  <button className="primary-button" onClick={() => void createShareLink()}>
                    <Share2 size={15} /> Gerar link seguro
                  </button>
                  {shareUrl && (
                    <div className="share-result">
                      <div>
                        <span>Link pronto para compartilhar</span>
                        <strong>{shareUrl}</strong>
                      </div>
                      <button onClick={() => void copyShareLink()}>
                        <Copy size={15} /> {copied ? "Copiado" : "Copiar"}
                      </button>
                      <a
                        href={shareUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Abrir presskit"
                      >
                        <ExternalLink size={15} />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            !isLoading && (
              <div className="dj-empty">
                <ImageIcon size={25} />
                <strong>Nenhum DJ cadastrado</strong>
                <span>Cadastre um DJ para ver as informações aqui.</span>
                <button className="primary-button" onClick={openCreateForm}>
                  <Plus size={15} /> Cadastrar DJ
                </button>
              </div>
            )
          )}
        </section>
      </div>
      {isFormOpen && (
        <div className="modal-backdrop">
          <form className="dj-form-modal dj-form-modal-modern" onSubmit={saveDj}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">{editingDjId ? "EDITAR CADASTRO" : "NOVO CADASTRO"}</span>
                <h2>{editingDjId ? "Editar DJ" : "Cadastrar DJ"}</h2>
                <p>Organize o perfil, os contatos e a identidade visual do artista.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Fechar"
                disabled={isSavingDj}
              >
                <X size={18} />
              </button>
            </div>

            {feedback?.error && (
              <div className="dj-form-error" role="alert">
                {feedback.text}
              </div>
            )}

            <section className="dj-form-section">
              <div className="dj-form-section-title">
                <span>01</span>
                <div>
                  <h3>Perfil e contato</h3>
                  <p>Dados principais para identificar e contatar o DJ.</p>
                </div>
              </div>
              <div className="dj-form-grid">
                <label>
                  Nome artístico
                  <input
                    value={form.artist_name}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, artist_name: event.target.value }))
                    }
                    placeholder="Ex.: Luna Salles"
                  />
                </label>
                <label>
                  Nome completo
                  <input
                    required
                    value={form.full_name}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, full_name: event.target.value }))
                    }
                    autoComplete="name"
                  />
                </label>
                <label>
                  E-mail
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, email: event.target.value }))
                    }
                    autoComplete="email"
                  />
                </label>
                <label>
                  Gênero / estilo
                  <input
                    value={form.genre}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, genre: event.target.value }))
                    }
                    placeholder="Ex.: House, Techno"
                  />
                </label>
                <label>
                  WhatsApp
                  <input
                    type="tel"
                    value={form.whatsapp}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, whatsapp: event.target.value }))
                    }
                    autoComplete="tel"
                  />
                </label>
                <label>
                  Localização
                  <input
                    value={form.location}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, location: event.target.value }))
                    }
                    autoComplete="address-level2"
                  />
                </label>
                <label>
                  Data de nascimento
                  <input
                    type="date"
                    value={form.birth_date}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, birth_date: event.target.value }))
                    }
                  />
                </label>
                <label>
                  CPF
                  <input
                    value={form.cpf}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, cpf: event.target.value }))
                    }
                    inputMode="numeric"
                  />
                </label>
                <label>
                  Cachê base (R$)
                  <input
                    min="0"
                    step="0.01"
                    type="number"
                    value={form.base_price}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, base_price: event.target.value }))
                    }
                  />
                </label>
                <label>
                  Chave Pix
                  <input
                    value={form.pix_key}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, pix_key: event.target.value }))
                    }
                  />
                </label>
              </div>
            </section>

            <section className="dj-form-section">
              <div className="dj-form-section-title">
                <span>02</span>
                <div>
                  <h3>Links e identidade</h3>
                  <p>Portfólio, redes sociais e endereço da identidade visual.</p>
                </div>
              </div>
              <div className="dj-form-grid">
                <label>
                  Portfólio
                  <input
                    type="url"
                    value={form.portfolio_url}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, portfolio_url: event.target.value }))
                    }
                    placeholder="https://"
                  />
                </label>
                <label>
                  Instagram
                  <input
                    type="url"
                    value={form.instagram_url}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, instagram_url: event.target.value }))
                    }
                    placeholder="https://instagram.com/"
                  />
                </label>
                <label>
                  YouTube
                  <input
                    type="url"
                    value={form.youtube_url}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, youtube_url: event.target.value }))
                    }
                    placeholder="https://youtube.com/"
                  />
                </label>
                <label>
                  TikTok
                  <input
                    type="url"
                    value={form.tiktok_url}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, tiktok_url: event.target.value }))
                    }
                    placeholder="https://tiktok.com/@"
                  />
                </label>
                <label>
                  SoundCloud
                  <input
                    type="url"
                    value={form.soundcloud_url}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, soundcloud_url: event.target.value }))
                    }
                    placeholder="https://soundcloud.com/"
                  />
                </label>
                <label>
                  Identidade visual
                  <input
                    type="url"
                    value={form.branding_url}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, branding_url: event.target.value }))
                    }
                    placeholder="https://"
                  />
                </label>
              </div>
            </section>

            <section className="dj-form-section">
              <div className="dj-form-section-title">
                <span>03</span>
                <div>
                  <h3>Fotos do perfil</h3>
                  <p>Imagens JPG, PNG, WEBP, AVIF ou GIF de até 6 MB.</p>
                </div>
              </div>
              <div className="dj-form-images">
                <div className="dj-crop-card">
                  <div className="dj-crop-title">
                    <div>
                      <strong>Foto de perfil</strong>
                      <span>Prévia circular · proporção 1:1</span>
                    </div>
                    <ImageIcon size={17} />
                  </div>
                  <div className="dj-crop-preview dj-avatar-crop-preview">
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt="Prévia ajustada da foto de perfil"
                        style={getCropImageStyle(avatarDimensions, avatarCrop, avatarAspectRatio)}
                        onLoad={(event) =>
                          setAvatarDimensions({
                            width: event.currentTarget.naturalWidth,
                            height: event.currentTarget.naturalHeight,
                          })
                        }
                      />
                    ) : (
                      <ImageIcon size={24} />
                    )}
                    <span className="dj-crop-preview-label">Prévia do avatar</span>
                  </div>
                  <label className="dj-image-select">
                    <Upload size={14} />
                    {avatarFile
                      ? "Trocar imagem"
                      : avatarPreview
                        ? "Substituir foto"
                        : "Escolher foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                      onChange={(event) => handleDjImageChange(event, "avatar")}
                    />
                  </label>
                  <div className="dj-crop-controls">
                    <label>
                      Zoom{" "}
                      <input
                        type="range"
                        min="1"
                        max="3"
                        step="0.01"
                        value={avatarCrop.zoom}
                        onChange={(event) =>
                          setAvatarCrop((current) => ({
                            ...current,
                            zoom: Number(event.target.value),
                          }))
                        }
                      />
                    </label>
                    <label>
                      Horizontal{" "}
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        value={avatarCrop.x}
                        onChange={(event) =>
                          setAvatarCrop((current) => ({
                            ...current,
                            x: Number(event.target.value),
                          }))
                        }
                      />
                    </label>
                    <label>
                      Vertical{" "}
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        value={avatarCrop.y}
                        onChange={(event) =>
                          setAvatarCrop((current) => ({
                            ...current,
                            y: Number(event.target.value),
                          }))
                        }
                      />
                    </label>
                  </div>
                </div>
                <div className="dj-crop-card">
                  <div className="dj-crop-title">
                    <div>
                      <strong>Imagem de capa</strong>
                      <span>Prévia horizontal · proporção 16:9</span>
                    </div>
                    <ImageIcon size={17} />
                  </div>
                  <div className="dj-crop-preview dj-background-crop-preview">
                    {backgroundPreview ? (
                      <img
                        src={backgroundPreview}
                        alt="Prévia ajustada da imagem de capa"
                        style={getCropImageStyle(
                          backgroundDimensions,
                          backgroundCrop,
                          backgroundAspectRatio,
                        )}
                        onLoad={(event) =>
                          setBackgroundDimensions({
                            width: event.currentTarget.naturalWidth,
                            height: event.currentTarget.naturalHeight,
                          })
                        }
                      />
                    ) : (
                      <ImageIcon size={24} />
                    )}
                    <span className="dj-crop-preview-label">Prévia da capa</span>
                  </div>
                  <label className="dj-image-select">
                    <Upload size={14} />
                    {backgroundFile
                      ? "Trocar imagem"
                      : backgroundPreview
                        ? "Substituir capa"
                        : "Escolher capa"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                      onChange={(event) => handleDjImageChange(event, "background")}
                    />
                  </label>
                  <div className="dj-crop-controls">
                    <label>
                      Zoom{" "}
                      <input
                        type="range"
                        min="1"
                        max="3"
                        step="0.01"
                        value={backgroundCrop.zoom}
                        onChange={(event) =>
                          setBackgroundCrop((current) => ({
                            ...current,
                            zoom: Number(event.target.value),
                          }))
                        }
                      />
                    </label>
                    <label>
                      Horizontal{" "}
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        value={backgroundCrop.x}
                        onChange={(event) =>
                          setBackgroundCrop((current) => ({
                            ...current,
                            x: Number(event.target.value),
                          }))
                        }
                      />
                    </label>
                    <label>
                      Vertical{" "}
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        value={backgroundCrop.y}
                        onChange={(event) =>
                          setBackgroundCrop((current) => ({
                            ...current,
                            y: Number(event.target.value),
                          }))
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>
            </section>

            <div className="dj-form-switches">
              <label>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, is_active: event.target.checked }))
                  }
                />
                <span>
                  <strong>DJ ativo</strong>
                  <small>Exibir como ativo no roster.</small>
                </span>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={form.unkash_enabled}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, unkash_enabled: event.target.checked }))
                  }
                />
                <span>
                  <strong>Habilitar Unkash</strong>
                  <small>Ativar recursos Unkash para este perfil.</small>
                </span>
              </label>
            </div>

            <div className="modal-actions dj-form-actions">
              <button
                type="button"
                className="profile-secondary"
                onClick={() => setIsFormOpen(false)}
                disabled={isSavingDj}
              >
                Cancelar
              </button>
              <button className="primary-button" type="submit" disabled={isSavingDj}>
                {isSavingDj ? "Salvando..." : editingDjId ? "Salvar alterações" : "Cadastrar DJ"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
