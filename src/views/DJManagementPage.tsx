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
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}-cortada.jpg`, {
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
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 py-5 pb-24 text-zinc-100 sm:px-6 lg:px-8">
      {/* Cabeçalho da página */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-400">
            CASTING · ROSTER
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            DJs
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-zinc-100 px-5 text-xs font-bold text-zinc-950 shadow-sm transition hover:bg-white"
        >
          <Plus size={16} />
          <span>Cadastrar DJ</span>
        </button>
      </header>

      {/* Feedback alinhado */}
      {feedback && (
        <div
          role={feedback.error ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium backdrop-blur-xl ${
            feedback.error
              ? "border-rose-400/25 bg-rose-500/10 text-rose-200"
              : "border-white/15 bg-white/[0.06] text-zinc-100"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.error ? <X size={15} /> : <Check size={15} />}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Fechar aviso"
            className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Faixa de seleção do roster */}
      <section className="unk-liquid-glass rounded-[26px] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <strong className="text-sm font-bold text-white">{djs.length} talentos</strong>
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
              {visibleDjs.length} exibidos
            </span>
          </div>

          <div className="unk-liquid-input flex h-10 w-full items-center gap-2 rounded-xl px-3 sm:w-64">
            <Search size={15} className="shrink-0 text-zinc-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar DJ"
              aria-label="Buscar DJ"
              className="w-full bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        {isLoading ? (
          <p role="status" className="mt-4 text-xs text-zinc-400">
            Carregando roster...
          </p>
        ) : (
          <div
            className="mt-4 flex items-stretch gap-2.5 overflow-x-auto pb-1"
            role="group"
            aria-label="Selecionar DJ"
          >
            {visibleDjs.map((dj) => {
              const isSelected = selectedDj?.id === dj.id;
              return (
                <button
                  key={dj.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedDj(dj);
                    setTab("overview");
                  }}
                  className={`flex w-[98px] shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border px-2.5 py-3 text-center transition ${
                    isSelected
                      ? "border-white/30 bg-white/[0.12] text-white shadow-md"
                      : "border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:border-white/15 hover:bg-white/[0.06] hover:text-zinc-100"
                  }`}
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 ${
                      isSelected ? "border-white" : "border-white/15"
                    }`}
                  >
                    <img
                      src={dj.avatar_url || images.djFour}
                      alt={getDjName(dj)}
                      className="h-full w-full object-cover"
                    />
                  </span>
                  <span className="w-full truncate text-xs font-semibold leading-tight">
                    {getDjName(dj)}
                  </span>
                </button>
              );
            })}

            {visibleDjs.length === 0 && (
              <div className="flex w-full items-center justify-center rounded-2xl border border-dashed border-white/15 py-6 text-xs text-zinc-400">
                Nenhum DJ encontrado
              </div>
            )}
          </div>
        )}
      </section>

      {/* Painel de detalhes do DJ selecionado */}
      <section className="unk-liquid-glass overflow-hidden rounded-[28px]">
        {selectedDj ? (
          <>
            {/* Cabeçalho do perfil compacto, proporcional e alinhado */}
            <div className="relative flex flex-col gap-5 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              {selectedDj.background_image_url && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    backgroundImage: `url(${selectedDj.background_image_url})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    maskImage: "linear-gradient(to right, transparent, black 40%, transparent)",
                    WebkitMaskImage:
                      "linear-gradient(to right, transparent, black 40%, transparent)",
                  }}
                />
              )}

              <div className="relative z-10 flex min-w-0 items-center gap-4 sm:gap-5">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-white/20 bg-zinc-900 shadow-lg sm:h-24 sm:w-24">
                  <img
                    src={selectedDj.avatar_url || images.djFour}
                    alt={getDjName(selectedDj)}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="min-w-0 space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-200">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        selectedDj.is_active ? "bg-emerald-400" : "bg-zinc-500"
                      }`}
                    />
                    {selectedDj.is_active ? "Ativo no roster" : "Inativo"}
                  </span>

                  <h2 className="truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    {getDjName(selectedDj)}
                  </h2>

                  <p className="truncate text-sm text-zinc-300">
                    {selectedDj.genre || "Artista UNK"} ·{" "}
                    {selectedDj.location || "Localização não informada"}
                  </p>
                </div>
              </div>

              <div className="relative z-10 flex shrink-0 flex-col items-start gap-3 sm:items-end">
                <div className="sm:text-right">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400">
                    Cachê base
                  </span>
                  <strong className="mt-0.5 block text-lg font-extrabold text-white">
                    {formatMoney(selectedDj.base_price)}
                  </strong>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTab("share")}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-zinc-100 px-4 text-xs font-bold text-zinc-950 shadow-sm transition hover:bg-white"
                  >
                    <Share2 size={15} />
                    <span>Compartilhar presskit</span>
                  </button>
                  <button
                    type="button"
                    onClick={openEditForm}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-zinc-100 transition hover:bg-white/[0.12]"
                  >
                    <span>Editar cadastro</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Abas alinhadas */}
            <div className="flex items-center gap-2 overflow-x-auto border-b border-white/10 px-5 sm:px-6">
              {(["overview", "media", "agenda", "share"] as const).map((value) => {
                const labels = {
                  overview: "Visão geral",
                  media: "Mídias",
                  agenda: "Agenda",
                  share: "Link público",
                };
                const isActive = tab === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTab(value)}
                    className={`inline-flex h-12 shrink-0 items-center border-b-2 px-3 text-xs font-semibold transition ${
                      isActive
                        ? "border-white text-white"
                        : "border-transparent text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {labels[value]}
                  </button>
                );
              })}
            </div>

            {/* Aba: Visão geral */}
            {tab === "overview" && (
              <div className="grid grid-cols-1 gap-4 p-5 sm:p-6 lg:grid-cols-3">
                <div className="unk-liquid-tile rounded-2xl p-5 lg:col-span-2">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <span className="text-sm font-semibold text-white">
                      Informações profissionais
                    </span>
                    <FileText size={16} className="text-zinc-400" />
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Nome completo
                      </span>
                      <strong className="mt-1 block text-sm font-medium text-white">
                        {selectedDj.full_name || "—"}
                      </strong>
                    </div>
                    <div>
                      <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Contato
                      </span>
                      <strong className="mt-1 block text-sm font-medium text-white">
                        {selectedDj.whatsapp ?? selectedDj.email}
                      </strong>
                    </div>
                    <div>
                      <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        E-mail
                      </span>
                      <strong className="mt-1 block break-all text-sm font-medium text-white">
                        {selectedDj.email}
                      </strong>
                    </div>
                    <div>
                      <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Base de trabalho
                      </span>
                      <strong className="mt-1 block text-sm font-medium text-white">
                        {selectedDj.location || "—"}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="unk-liquid-tile flex flex-col justify-between rounded-2xl p-5">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                      PRÓXIMA AÇÃO
                    </span>
                    <h3 className="mt-2 text-base font-bold text-white">
                      Complete o presskit de {getDjName(selectedDj)}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                      Adicione fotos, logo e backdrop para deixar o material pronto para
                      produtores.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setTab("media")}
                    className="mt-5 inline-flex h-10 w-fit items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-white transition hover:bg-white/[0.12]"
                  >
                    <span>Gerenciar mídias</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* Aba: Mídias */}
            {tab === "media" && (
              <div className="p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white">Presskit e materiais</h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {media.length} arquivos cadastrados · imagens, vídeos e documentos
                    </p>
                  </div>

                  <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-zinc-100 px-4 text-xs font-bold text-zinc-950 transition hover:bg-white">
                    <Upload size={15} />
                    <span>Enviar mídia</span>
                    <input
                      type="file"
                      accept="image/*,video/*,.pdf,.zip"
                      className="hidden"
                      onChange={uploadMedia}
                    />
                  </label>
                </div>

                {media.length ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {media.map((item) => (
                      <div
                        key={item.id}
                        className="unk-liquid-tile overflow-hidden rounded-2xl"
                      >
                        {item.file_type === "image" ? (
                          <img
                            src={item.file_url}
                            alt={item.file_name}
                            className="h-32 w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-32 w-full items-center justify-center bg-white/[0.04] text-zinc-300">
                            <FileText size={26} />
                          </div>
                        )}
                        <div className="p-3">
                          <strong className="block truncate text-xs font-semibold text-white">
                            {item.file_name}
                          </strong>
                          <span className="mt-0.5 block text-[11px] capitalize text-zinc-400">
                            {item.category}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
                    <ImageIcon size={26} className="text-zinc-400" />
                    <strong className="text-sm font-semibold text-white">
                      Seu presskit começa aqui
                    </strong>
                    <span className="text-xs text-zinc-400">
                      Envie fotos, logos, vídeos e materiais do DJ.
                    </span>
                    <label className="mt-2 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-white transition hover:bg-white/[0.12]">
                      <span>Escolher primeiro arquivo</span>
                      <Upload size={14} />
                      <input
                        type="file"
                        accept="image/*,video/*,.pdf,.zip"
                        className="hidden"
                        onChange={uploadMedia}
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Aba: Agenda */}
            {tab === "agenda" && (
              <div className="p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Agenda de {getDjName(selectedDj)}
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Shows cadastrados no workspace.
                    </p>
                  </div>
                  <CalendarPlus size={20} className="text-zinc-300" />
                </div>

                <form
                  className="mb-5 grid grid-cols-1 items-center gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_0.8fr_auto]"
                  onSubmit={addEvent}
                >
                  <input
                    required
                    placeholder="Nome do evento"
                    value={eventForm.event_name}
                    onChange={(event) =>
                      setEventForm({ ...eventForm, event_name: event.target.value })
                    }
                    className="unk-liquid-input h-10 rounded-xl px-3 text-xs"
                  />
                  <input
                    required
                    type="date"
                    value={eventForm.event_date}
                    onChange={(event) =>
                      setEventForm({ ...eventForm, event_date: event.target.value })
                    }
                    className="unk-liquid-input h-10 rounded-xl px-3 text-xs"
                  />
                  <input
                    placeholder="Local"
                    value={eventForm.location}
                    onChange={(event) =>
                      setEventForm({ ...eventForm, location: event.target.value })
                    }
                    className="unk-liquid-input h-10 rounded-xl px-3 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Cachê"
                    value={eventForm.fee}
                    onChange={(event) => setEventForm({ ...eventForm, fee: event.target.value })}
                    className="unk-liquid-input h-10 rounded-xl px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-zinc-100 px-5 text-xs font-bold text-zinc-950 transition hover:bg-white sm:col-span-2 lg:col-span-1"
                  >
                    <Plus size={15} />
                    <span>Adicionar</span>
                  </button>
                </form>

                <div className="space-y-2">
                  {events.length ? (
                    events.map((item) => {
                      const [day, month] = formatDate(item.event_date).split(" ");
                      return (
                        <div
                          key={item.id}
                          className="unk-liquid-tile flex items-center justify-between gap-3 rounded-2xl p-3"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-zinc-100 text-zinc-950">
                              <strong className="text-sm font-extrabold leading-none">{day}</strong>
                              <span className="mt-0.5 text-[9px] font-bold uppercase">
                                {month}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <strong className="block truncate text-sm font-semibold text-white">
                                {item.event_name}
                              </strong>
                              <span className="block truncate text-xs text-zinc-400">
                                {item.location || "Local a confirmar"}
                              </span>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <span className="block text-sm font-bold text-white">
                              {formatMoney(item.cache_value)}
                            </span>
                            <small className="block text-[11px] text-zinc-400">
                              {getStatusLabel(item.status)}
                            </small>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
                      <CalendarDays size={25} className="text-zinc-400" />
                      <strong className="text-sm font-semibold text-white">
                        Agenda ainda vazia
                      </strong>
                      <span className="text-xs text-zinc-400">
                        Cadastre o primeiro evento deste DJ.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Aba: Link público */}
            {tab === "share" && (
              <div className="mx-auto flex max-w-xl flex-col items-center p-6 text-center sm:p-8">
                <div className="unk-liquid-tile flex h-12 w-12 items-center justify-center rounded-2xl text-zinc-100">
                  <Share2 size={20} />
                </div>
                <h3 className="mt-4 text-xl font-bold text-white">Presskit público</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Crie um link temporário para produtores acessarem o material de{" "}
                  {getDjName(selectedDj)}.
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-zinc-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-400" />
                    Fotos e presskit
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-400" />
                    Link com validade de 7 dias
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void createShareLink()}
                  className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-zinc-100 px-5 text-xs font-bold text-zinc-950 transition hover:bg-white"
                >
                  <Share2 size={15} />
                  <span>Gerar link seguro</span>
                </button>

                {shareUrl && (
                  <div className="unk-liquid-tile mt-6 flex w-full items-center gap-3 rounded-2xl p-3 text-left">
                    <div className="min-w-0 flex-1">
                      <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                        Link pronto para compartilhar
                      </span>
                      <strong className="mt-0.5 block truncate text-xs font-semibold text-white">
                        {shareUrl}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => void copyShareLink()}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 text-xs font-semibold text-white transition hover:bg-white/[0.12]"
                    >
                      <Copy size={14} />
                      <span>{copied ? "Copiado" : "Copiar"}</span>
                    </button>

                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Abrir presskit"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition hover:bg-white/[0.12]"
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          !isLoading && (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 p-8 text-center">
              <ImageIcon size={28} className="text-zinc-400" />
              <strong className="text-base font-semibold text-white">Nenhum DJ cadastrado</strong>
              <span className="text-xs text-zinc-400">
                Cadastre um DJ para ver as informações aqui.
              </span>
              <button
                type="button"
                onClick={openCreateForm}
                className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-zinc-100 px-5 text-xs font-bold text-zinc-950 transition hover:bg-white"
              >
                <Plus size={15} />
                <span>Cadastrar DJ</span>
              </button>
            </div>
          )
        )}
      </section>

      {/* Modal de cadastro / edição */}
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