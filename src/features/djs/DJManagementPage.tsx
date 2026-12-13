import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Check, Image as ImageIcon, Plus, Search, Upload, X } from "lucide-react";
import type { DjEvent, DjMedia, DjRecord } from "@/features/djs/lib/types";
import { useAuth } from "@/features/auth/auth";
import {
  createEvent,
  createMedia,
  createShareLink as createWorkerShareLink,
  deleteMedia,
  getDjMediaPreviewUrl,
  listDjs,
  loadDjDetails,
  saveDj as saveWorkerDj,
  uploadDjFile,
  uploadDjProfileImage,
} from "@/features/djs/lib/djWorkerService";
import {
  avatarAspectRatio,
  backgroundAspectRatio,
  createCroppedImage,
  emptyDjForm,
  emptyEventForm,
  getDjName,
  getCropImageStyle,
  getStatusLabel,
  imageExtensions,
  initialImageCrop,
  maxImageSize,
  type DjEventForm,
  type DjForm,
  type ImageCrop,
  type ImageDimensions,
} from "./lib/model";
import { DjFormModal } from "./components/DjFormModal";
import { DjProfilePanel } from "./components/DjProfilePanel";
import { useDjsData } from "./hooks/useDjsData";

function getDjInitials(dj: DjRecord) {
  return getDjName(dj)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function DJManagementPage({ initialDjId }: { initialDjId?: string | null }) {
  const { user } = useAuth();
  const {
    djs,
    setDjs,
    selectedDj,
    setSelectedDj,
    events,
    setEvents,
    media,
    setMedia,
    mediaPreviewUrls,
    isLoading,
    feedback,
    setFeedback,
  } = useDjsData(initialDjId);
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
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);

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
    setShareUrl("");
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
        avatar_url: editingDjId ? (selectedDj?.avatar_url ?? null) : null,
        background_image_url: editingDjId ? (selectedDj?.background_image_url ?? null) : null,
      };
      let savedDj = await saveWorkerDj(editingDjId, payload);
      if (croppedAvatar || croppedBackground) {
        const [avatarUrl, backgroundImageUrl] = await Promise.all([
          croppedAvatar
            ? uploadDjProfileImage(savedDj.id, croppedAvatar, "avatar")
            : Promise.resolve(savedDj.avatar_url),
          croppedBackground
            ? uploadDjProfileImage(savedDj.id, croppedBackground, "background")
            : Promise.resolve(savedDj.background_image_url),
        ]);
        savedDj = await saveWorkerDj(savedDj.id, {
          avatar_url: avatarUrl,
          background_image_url: backgroundImageUrl,
        });
      }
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
        text: "Não foi possível salvar o cadastro no Worker.",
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
    try {
      const data = await createEvent({
        user_id: user.id,
        dj_id: selectedDj.id,
        event_name: eventForm.event_name.trim(),
        title: eventForm.event_name.trim(),
        event_date: eventForm.event_date,
        location: eventForm.location.trim() || null,
        cache_value: eventForm.fee ? Number(eventForm.fee) : null,
      });
      setEvents((current) =>
        [...current, data].sort((a, b) => a.event_date.localeCompare(b.event_date)),
      );
      setEventForm(emptyEventForm);
      setFeedback({ text: "Evento adicionado à agenda.", error: false });
    } catch (error) {
      console.error("Não foi possível adicionar o evento:", error);
      setFeedback({ text: "Não foi possível adicionar o evento à agenda.", error: true });
    }
  }

  async function uploadMedia(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !selectedDj) return;
    try {
      const fileType = file.type.startsWith("image/")
        ? "image"
        : file.type.startsWith("video/")
          ? "video"
          : "document";
      const category =
        fileType === "image" ? "presskit" : fileType === "video" ? "performance" : "other";
      const key = await uploadDjFile(selectedDj.id, file);
      const data = await createMedia({
        dj_id: selectedDj.id,
        file_name: file.name,
        file_url: key,
        file_type: fileType,
        category,
        file_size: file.size,
      });
      setMedia((current) => [data, ...current]);
      setFeedback({ text: "Mídia adicionada ao presskit.", error: false });
    } catch (error) {
      console.error("Não foi possível enviar a mídia:", error);
      setFeedback({ text: "Não foi possível enviar esse arquivo.", error: true });
    }
  }

  async function removeMedia(item: DjMedia) {
    if (!selectedDj) return;
    if (!window.confirm(`Excluir o arquivo ${item.file_name}?`)) return;
    try {
      await deleteMedia(item.id);
      setMedia((current) => current.filter((mediaItem) => mediaItem.id !== item.id));
      setFeedback({ text: "Mídia excluída do D1 e do R2.", error: false });
    } catch (error) {
      console.error("Não foi possível excluir a mídia:", error);
      setFeedback({ text: "Não foi possível excluir essa mídia.", error: true });
    }
  }

  async function createShareLink() {
    if (!selectedDj || !user) {
      setFeedback({ text: "Entre na sua conta para gerar um link público.", error: true });
      return;
    }
    try {
      const result = await createWorkerShareLink(selectedDj.id);
      setShareUrl(`${window.location.origin}/presskit/${result.share_token}`);
      setCopied(false);
      setFeedback({ text: "Link público gerado e válido por 7 dias.", error: false });
    } catch (error) {
      console.error("Não foi possível gerar o link do presskit:", error);
      setFeedback({ text: "Não foi possível gerar o link público.", error: true });
    }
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
                    {dj.avatar_url ? (
                      <img
                        src={dj.avatar_url}
                        alt={getDjName(dj)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-zinc-800 text-xs font-bold text-white">
                        {getDjInitials(dj)}
                      </span>
                    )}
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

      <DjProfilePanel
        selectedDj={selectedDj}
        isLoading={isLoading}
        tab={tab}
        setTab={setTab}
        events={events}
        media={media}
        mediaPreviewUrls={mediaPreviewUrls}
        eventForm={eventForm}
        setEventForm={setEventForm}
        shareUrl={shareUrl}
        copied={copied}
        onEdit={openEditForm}
        onCreate={openCreateForm}
        onAddEvent={addEvent}
        onUploadMedia={uploadMedia}
        onRemoveMedia={(item) => void removeMedia(item)}
        onCreateShareLink={() => void createShareLink()}
        onCopyShareLink={() => void copyShareLink()}
        formatMoney={formatMoney}
        formatDate={formatDate}
      />

      {/* Modal de cadastro / edição */}
      {isFormOpen && (
        <DjFormModal
          editingDjId={editingDjId}
          form={form}
          setForm={setForm}
          isSavingDj={isSavingDj}
          feedback={feedback}
          avatarFile={avatarFile}
          backgroundFile={backgroundFile}
          avatarPreview={avatarPreview}
          backgroundPreview={backgroundPreview}
          avatarCrop={avatarCrop}
          setAvatarCrop={setAvatarCrop}
          backgroundCrop={backgroundCrop}
          setBackgroundCrop={setBackgroundCrop}
          avatarDimensions={avatarDimensions}
          setAvatarDimensions={setAvatarDimensions}
          backgroundDimensions={backgroundDimensions}
          setBackgroundDimensions={setBackgroundDimensions}
          onClose={() => setIsFormOpen(false)}
          onSave={saveDj}
          onImageChange={handleDjImageChange}
        />
      )}
    </div>
  );
}
