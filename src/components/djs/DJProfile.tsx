import { useArtistIdentity } from "@/hooks/useArtistIdentity";
import { identityStyle } from "@/components/dj/identity/theme";
import { ArtistHero } from "@/components/dj/identity/ArtistHero";
import { ArtistIdentityEditor } from "@/components/dj/identity/ArtistIdentityEditor";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { GlassCard } from "@/components/GlassCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MediaRenderer } from "@/components/dj/MediaRenderer";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useDJProfile } from "@/hooks/useDJProfile";
import { useDJStorageAvatar } from "@/hooks/useDJStorageAvatar";
import { MediaUploadDialog } from "@/components/dj/MediaUploadDialog";
import { ImageCropDialog } from "@/components/dj/ImageCropDialog";
import ShareMediaDialog from "@/components/dj/ShareMediaDialog";

import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { getDJSlug } from "@/lib/storage-utils";
import {
  Instagram,
  Music2,
  Youtube,
  Plus,
  ArrowLeft,
  Music,
  ExternalLink,
  Edit2,
  Image as ImageIcon,
  Loader2,
  ChevronDown,
  Trash2,
} from "lucide-react";
import { format, parseISO, isValid } from "date-fns";
import { ptBR } from "date-fns/locale";

const safeFormatDate = (
  dateValue: string | null | undefined,
  formatStr: string,
): string => {
  if (!dateValue) return "—";
  try {
    const date = parseISO(dateValue);
    if (!isValid(date)) return "—";
    return format(date, formatStr, { locale: ptBR });
  } catch {
    return "—";
  }
};

export default function DJProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdmin, user } = useAuth();
  const queryClient = useQueryClient();
  const { data, isLoading, refetch } = useDJProfile(id || "");
  const { toast } = useToast();

  const [uploadMediaDialogOpen, setUploadMediaDialogOpen] = useState(false);
  const [shareMediaDialogOpen, setShareMediaDialogOpen] = useState(false);
  const [addUnkashDialogOpen, setAddUnkashDialogOpen] = useState(false);
  const [unkashLoading, setUnkashLoading] = useState(false);
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [cropSource, setCropSource] = useState("");
  const [cropTarget, setCropTarget] = useState<"avatar" | "background" | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [backgroundPreview, setBackgroundPreview] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editFormData, setEditFormData] = useState<any>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [backgroundFile, setBackgroundFile] = useState<File | null>(null);

  useEffect(() => {
    return () => {
      if (cropSource) URL.revokeObjectURL(cropSource);
    };
  }, [cropSource]);
  const [expandedMediaSections, setExpandedMediaSections] = useState({
    photos: true,
    videos: true,
    logos: true,
  });

  // Memoize ou extraia os dados com segurança
  const dj = data?.dj;
  const { identity } = useArtistIdentity(dj?.id);
  const djName = dj?.artist_name || dj?.full_name || "";
  const { avatarUrl: storageAvatarUrl } = useDJStorageAvatar(
    djName,
    dj?.avatar_url,
  );

  const handleDeleteMedia = async (mediaId: string) => {
    if (!confirm("Tem certeza que deseja excluir este arquivo?")) return;
    try {
      const { error } = await supabase
        .from("media_files")
        .delete()
        .eq("id", mediaId);
      if (error) throw error;
      toast({ title: "Sucesso", description: "Arquivo excluído." });
      refetch();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Erro ao excluir arquivo.",
      });
    }
  };

  const handleToggleUnkash = async () => {
    if (!dj) return;
    setUnkashLoading(true);
    try {
      const { error } = await supabase
        .from("djs")
        .update({ unkash_enabled: !dj.unkash_enabled })
        .eq("id", dj.id);
      if (error) throw error;
      toast({
        title: "Sucesso",
        description: `Unkash ${!dj.unkash_enabled ? "ativado" : "desativado"}!`,
      });
      refetch();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Erro ao atualizar Unkash.",
      });
    } finally {
      setUnkashLoading(false);
    }
  };

  const handleEditClick = () => {
    if (dj) {
      setEditFormData({ ...dj });
      setAvatarFile(null);
      setBackgroundFile(null);
      setAvatarPreview(storageAvatarUrl || dj.avatar_url || "");
      setBackgroundPreview(dj.background_image_url || "");
      setEditDialogOpen(true);
    }
  };

  const openImageCrop = (file: File | undefined, target: "avatar" | "background") => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ variant: "destructive", title: "Arquivo inválido", description: "Selecione uma imagem." });
      return;
    }
    setCropTarget(target);
    setCropSource(URL.createObjectURL(file));
    setCropDialogOpen(true);
  };

  const handleCropComplete = (dataUrl: string) => {
    if (!cropTarget) return;
    const [header, base64] = dataUrl.split(",");
    const mime = header.match(/data:(.*?);base64/)?.[1] || "image/jpeg";
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const file = new File([bytes], `${cropTarget}.jpg`, { type: mime });
    if (cropTarget === "avatar") {
      setAvatarFile(file);
      setAvatarPreview(dataUrl);
    } else {
      setBackgroundFile(file);
      setBackgroundPreview(dataUrl);
    }
    setCropSource("");
    setCropTarget(null);
  };

  const handleSaveProfile = async () => {
    if (!dj?.id || !editFormData) return;
    setEditLoading(true);
    try {
      let avatarUrl = dj.avatar_url;
      let backgroundImageUrl = dj.background_image_url;
      const djSlug = getDJSlug(
        editFormData.artist_name || editFormData.full_name || "dj",
      );

      if (avatarFile) {
        const fileExt = avatarFile.name.split(".").pop();
        const filePath = `${djSlug}/avatar_${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(filePath, avatarFile);
        if (uploadError) throw uploadError;
        const publicUrl = supabase.storage
          .from("avatars")
          .getPublicUrl(filePath).data.publicUrl;
        // Add cache buster to ensure browser fetches latest
        avatarUrl = `${publicUrl}?t=${Date.now()}`;
      }

      if (backgroundFile) {
        const filePath = `${djSlug}/background_${Date.now()}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(filePath, backgroundFile);
        if (uploadError) throw uploadError;
        const publicUrl = supabase.storage
          .from("avatars")
          .getPublicUrl(filePath).data.publicUrl;
        // Add cache buster to ensure browser fetches latest
        backgroundImageUrl = `${publicUrl}?t=${Date.now()}`;
      }

      const { error } = await supabase
        .from("djs")
        .update({
          artist_name: editFormData.artist_name,
          full_name: editFormData.full_name,
          email: editFormData.email,
          whatsapp: editFormData.whatsapp,
          location: editFormData.location,
          avatar_url: avatarUrl,
          background_image_url: backgroundImageUrl,
          base_price: editFormData.base_price
            ? parseFloat(editFormData.base_price)
            : null,
        })
        .eq("id", dj.id);

      if (error) throw error;
      toast({ title: "Sucesso!", description: "Perfil atualizado." });
      setEditDialogOpen(false);

      // Invalidate DJ-related queries to update all views
      queryClient.invalidateQueries({ queryKey: ["dj-profile"] });
      queryClient.invalidateQueries({ queryKey: ["djs"] });

      refetch();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message,
      });
    } finally {
      setEditLoading(false);
    }
  };

  const handleCloseEditDialog = () => {
    setEditDialogOpen(false);
    setEditFormData(null);
    setAvatarFile(null);
    setBackgroundFile(null);
    setAvatarPreview("");
    setBackgroundPreview("");
    setCropDialogOpen(false);
    setCropTarget(null);
    setCropSource("");
  };

  const handleBack = () => {
    const historyIndex = (window.history.state as { idx?: unknown } | null)?.idx;
    if (typeof historyIndex === "number" && historyIndex > 0) {
      navigate(-1);
    } else {
      navigate("/djs", { replace: true });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!dj) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p>DJ não encontrado ou ID inválido.</p>
        <Button onClick={handleBack} variant="link">
          Voltar
        </Button>
      </div>
    );
  }

  // Cálculos financeiros simplificados
  const totalUnkash =
    data.unkash?.reduce((sum, u) => sum + (u.amount || 0), 0) || 0;
  const mediaFiles = data.media || [];

  return (
    // CORREÇÃO: Sintaxe da className corrigida
    <div
      className="artist-profile min-h-[100dvh]"
      style={identityStyle(identity)}
    >
      <div className="container mx-auto max-w-7xl md:my-6">
        <div className="flex justify-between gap-4 px-6 py-5">
          <Button variant="ghost" onClick={handleBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>
          <Button variant="outline" onClick={handleEditClick}>
            <Edit2 className="mr-2 h-4 w-4" />
            Editar dados
          </Button>
        </div>
        <ArtistHero
          identity={identity}
          name={djName}
          genre={dj.genre}
          avatar={storageAvatarUrl}
          fallbackCover={dj.background_image_url}
        >
          {dj.instagram_url && (
            <a
              className="artist-action"
              href={dj.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram
            </a>
          )}
          {dj.soundcloud_url && (
            <a
              className="artist-action"
              href={dj.soundcloud_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              SoundCloud
            </a>
          )}
        </ArtistHero>

        {/* Tabs */}
        <div className="px-6">
          <Tabs defaultValue="info" className="mt-8">
            <TabsList className="flex w-full justify-start overflow-x-auto bg-card">
              <TabsTrigger value="info">Geral</TabsTrigger>
              <TabsTrigger value="events">Agenda</TabsTrigger>
              <TabsTrigger value="media">Mídia</TabsTrigger>
              <TabsTrigger value="financeiro">Financeiro</TabsTrigger>
              <TabsTrigger value="unkash">Unkash</TabsTrigger>
              {isAdmin && (
                <TabsTrigger value="identity">Identidade visual</TabsTrigger>
              )}
            </TabsList>

            {isAdmin && (
              <TabsContent value="identity" className="mt-6">
                <ArtistIdentityEditor
                  key={dj.id}
                  djId={dj.id}
                  artistName={djName}
                  genre={dj.genre}
                  avatar={storageAvatarUrl}
                  fallbackCover={dj.background_image_url}
                />
              </TabsContent>
            )}
            <TabsContent value="info" className="space-y-6 mt-6">
              <GlassCard className="p-6">
                <h2 className="text-2xl font-bold mb-4">
                  Informações Profissionais
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <InfoCard
                    label="Nome Artístico"
                    value={dj.artist_name || "—"}
                  />
                  <InfoCard label="Nome Completo" value={dj.full_name || "—"} />
                  <InfoCard label="Gênero" value={dj.genre || "—"} />
                  <InfoCard
                    label="Cachê Base"
                    value={
                      dj.base_price
                        ? `R$ ${dj.base_price.toLocaleString("pt-BR")}`
                        : "—"
                    }
                  />
                  <InfoCard label="Email" value={dj.email || "—"} />
                  <InfoCard
                    label="WhatsApp"
                    value={dj.whatsapp ? String(dj.whatsapp) : "—"}
                  />
                  <InfoCard label="Localização" value={dj.location || "—"} />
                  <InfoCard
                    label="Data de Nascimento"
                    value={safeFormatDate(dj.birth_date, "dd/MM/yyyy")}
                  />
                  <InfoCard label="CPF" value={dj.cpf || "—"} />
                  <InfoCard label="Chave Pix" value={dj.pix_key || "—"} />
                </div>
              </GlassCard>

              {/* Links Sociais */}
              <GlassCard className="p-6">
                <h2 className="text-xl font-bold mb-4">
                  Links e Redes Sociais
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {dj.instagram_url && (
                    <LinkCard
                      label="Instagram"
                      url={dj.instagram_url}
                      icon={<Instagram className="w-4 h-4" />}
                    />
                  )}
                  {dj.soundcloud_url && (
                    <LinkCard
                      label="SoundCloud"
                      url={dj.soundcloud_url}
                      icon={<Music2 className="w-4 h-4" />}
                    />
                  )}
                  {dj.youtube_url && (
                    <LinkCard
                      label="YouTube"
                      url={dj.youtube_url}
                      icon={<Youtube className="w-4 h-4" />}
                    />
                  )}
                  {dj.tiktok_url && (
                    <LinkCard
                      label="TikTok"
                      url={dj.tiktok_url}
                      icon={<Music className="w-4 h-4" />}
                    />
                  )}
                  {!dj.instagram_url &&
                    !dj.soundcloud_url &&
                    !dj.youtube_url &&
                    !dj.tiktok_url && (
                      <p className="text-muted-foreground col-span-2">
                        Nenhum link cadastrado.
                      </p>
                    )}
                </div>
              </GlassCard>
            </TabsContent>

            {/* Events Tab */}
            <TabsContent value="events" className="mt-6">
              <GlassCard className="p-6">
                <h2 className="text-xl font-bold mb-4">Próximos Eventos</h2>
                {data.events?.length ? (
                  <div className="space-y-4">
                    {data.events.map((event: any) => (
                      <div
                        key={event.id}
                        className="p-4 rounded-xl border bg-card flex justify-between items-center"
                      >
                        <div>
                          <h3 className="font-bold">{event.event_name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {safeFormatDate(event.event_date, "dd/MM/yyyy")}
                            {event.location && ` • ${event.location}`}
                          </p>
                          {event.cache_value && (
                            <p className="text-sm font-medium text-primary mt-1">
                              R${" "}
                              {Number(event.cache_value).toLocaleString(
                                "pt-BR",
                              )}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge>
                            {event.status === "pending"
                              ? "Pendente"
                              : event.status || "Pendente"}
                          </Badge>
                          {event.payment_status && (
                            <Badge variant="outline" className="text-xs">
                              {event.payment_status}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">
                    Nenhum evento agendado.
                  </p>
                )}
              </GlassCard>
            </TabsContent>

            {/* Media Tab */}
            <TabsContent value="media" className="mt-6">
              <GlassCard className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-bold">Mídias</h2>
                    <p className="text-sm text-muted-foreground">
                      {mediaFiles.length} arquivo(s)
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setShareMediaDialogOpen(true)}
                      size="sm"
                      variant="outline"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" /> Gerar Link
                    </Button>
                    <Button
                      onClick={() => setUploadMediaDialogOpen(true)}
                      size="sm"
                    >
                      <Plus className="w-4 h-4 mr-2" /> Enviar
                    </Button>
                  </div>
                </div>

                {mediaFiles.length > 0 ? (
                  <div className="space-y-8">
                    {/* Fotos */}
                    {mediaFiles.filter(
                      (m) =>
                        (m.file_type === "image" ||
                          m.category === "presskit") &&
                        m.category !== "logo",
                    ).length > 0 && (
                      <div>
                        <button
                          onClick={() =>
                            setExpandedMediaSections((prev) => ({
                              ...prev,
                              photos: !prev.photos,
                            }))
                          }
                          className="w-full text-left mb-4 flex items-center gap-2 hover:opacity-70 transition-opacity"
                          aria-expanded={expandedMediaSections.photos}
                        >
                          <ChevronDown
                            className={`w-5 h-5 transition-transform ${expandedMediaSections.photos ? "" : "-rotate-90"}`}
                          />
                          <ImageIcon className="w-5 h-5" />
                          <span className="text-lg font-semibold">
                            Fotos (
                            {
                              mediaFiles.filter(
                                (m) =>
                                  (m.file_type === "image" ||
                                    m.category === "presskit") &&
                                  m.category !== "logo",
                              ).length
                            }
                            )
                          </span>
                        </button>
                        {expandedMediaSections.photos && (
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {mediaFiles
                              .filter(
                                (m) =>
                                  (m.file_type === "image" ||
                                    m.category === "presskit") &&
                                  m.category !== "logo",
                              )
                              .map((media: any) => (
                                <div
                                  key={media.id}
                                  className="group relative rounded-xl overflow-hidden border bg-card aspect-square"
                                >
                                  <MediaRenderer
                                    file_url={media.file_url}
                                    file_type={media.file_type || "image"}
                                    file_name={media.file_name || "Arquivo"}
                                    className="w-full h-full object-cover"
                                  />
                                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 justify-between">
                                    <div className="flex-1">
                                      <p className="text-white text-xs truncate">
                                        {media.file_name || "Arquivo"}
                                      </p>
                                      <p className="text-white/70 text-xs">
                                        {media.category}
                                      </p>
                                    </div>
                                    {isAdmin && (
                                      <button
                                        onClick={() =>
                                          handleDeleteMedia(media.id)
                                        }
                                        className="ml-2 p-1.5 bg-red-500/80 hover:bg-red-600 rounded transition-colors"
                                        title="Deletar"
                                      >
                                        <Trash2 className="w-4 h-4 text-white" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Vídeos */}
                    {mediaFiles.filter(
                      (m) =>
                        m.file_type === "video" || m.category === "backdrop",
                    ).length > 0 && (
                      <div>
                        <button
                          onClick={() =>
                            setExpandedMediaSections((prev) => ({
                              ...prev,
                              videos: !prev.videos,
                            }))
                          }
                          className="w-full text-left mb-4 flex items-center gap-2 hover:opacity-70 transition-opacity"
                          aria-expanded={expandedMediaSections.videos}
                        >
                          <ChevronDown
                            className={`w-5 h-5 transition-transform ${expandedMediaSections.videos ? "" : "-rotate-90"}`}
                          />
                          <Music2 className="w-5 h-5" />
                          <span className="text-lg font-semibold">
                            Vídeos (
                            {
                              mediaFiles.filter(
                                (m) =>
                                  m.file_type === "video" ||
                                  m.category === "backdrop",
                              ).length
                            }
                            )
                          </span>
                        </button>
                        {expandedMediaSections.videos && (
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {mediaFiles
                              .filter(
                                (m) =>
                                  m.file_type === "video" ||
                                  m.category === "backdrop",
                              )
                              .map((media: any) => (
                                <div
                                  key={media.id}
                                  className="group relative rounded-xl overflow-hidden border bg-card aspect-square"
                                >
                                  <MediaRenderer
                                    file_url={media.file_url}
                                    file_type={media.file_type || "video"}
                                    file_name={media.file_name || "Arquivo"}
                                    className="w-full h-full object-cover"
                                  />
                                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 justify-between">
                                    <div className="flex-1">
                                      <p className="text-white text-xs truncate">
                                        {media.file_name || "Arquivo"}
                                      </p>
                                      <p className="text-white/70 text-xs">
                                        {media.category}
                                      </p>
                                    </div>
                                    {isAdmin && (
                                      <button
                                        onClick={() =>
                                          handleDeleteMedia(media.id)
                                        }
                                        className="ml-2 p-1.5 bg-red-500/80 hover:bg-red-600 rounded transition-colors"
                                        title="Deletar"
                                      >
                                        <Trash2 className="w-4 h-4 text-white" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Logo */}
                    {mediaFiles.filter((m) => m.category === "logo").length >
                      0 && (
                      <div>
                        <button
                          onClick={() =>
                            setExpandedMediaSections((prev) => ({
                              ...prev,
                              logos: !prev.logos,
                            }))
                          }
                          className="w-full text-left mb-4 flex items-center gap-2 hover:opacity-70 transition-opacity"
                          aria-expanded={expandedMediaSections.logos}
                        >
                          <ChevronDown
                            className={`w-5 h-5 transition-transform ${expandedMediaSections.logos ? "" : "-rotate-90"}`}
                          />
                          <ImageIcon className="w-5 h-5" />
                          <span className="text-lg font-semibold">
                            Logo (
                            {
                              mediaFiles.filter((m) => m.category === "logo")
                                .length
                            }
                            )
                          </span>
                        </button>
                        {expandedMediaSections.logos && (
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {mediaFiles
                              .filter((m) => m.category === "logo")
                              .map((media: any) => (
                                <div
                                  key={media.id}
                                  className="group relative rounded-xl overflow-hidden border bg-card aspect-square"
                                >
                                  <MediaRenderer
                                    file_url={media.file_url}
                                    file_type={media.file_type || "image"}
                                    file_name={media.file_name || "Arquivo"}
                                    className="w-full h-full object-cover"
                                  />
                                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 justify-between">
                                    <div className="flex-1">
                                      <p className="text-white text-xs truncate">
                                        {media.file_name || "Arquivo"}
                                      </p>
                                      <p className="text-white/70 text-xs">
                                        {media.category}
                                      </p>
                                    </div>
                                    {isAdmin && (
                                      <button
                                        onClick={() =>
                                          handleDeleteMedia(media.id)
                                        }
                                        className="ml-2 p-1.5 bg-red-500/80 hover:bg-red-600 rounded transition-colors"
                                        title="Deletar"
                                      >
                                        <Trash2 className="w-4 h-4 text-white" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>Nenhuma mídia cadastrada.</p>
                    <p className="text-sm">
                      Clique em Enviar para adicionar arquivos.
                    </p>
                  </div>
                )}
              </GlassCard>
            </TabsContent>

            {/* Financeiro Tab */}
            <TabsContent value="financeiro" className="mt-6 space-y-6">
              <GlassCard className="p-6">
                <h2 className="text-xl font-bold mb-4">Resumo Financeiro</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl border bg-card text-center">
                    <p className="text-xs text-muted-foreground uppercase">
                      Total Eventos
                    </p>
                    <p className="text-2xl font-black text-primary">
                      R${" "}
                      {(
                        data.events?.reduce(
                          (sum, e) => sum + (Number(e.cache_value) || 0),
                          0,
                        ) || 0
                      ).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border bg-card text-center">
                    <p className="text-xs text-muted-foreground uppercase">
                      Pagamentos
                    </p>
                    <p className="text-2xl font-black">
                      R${" "}
                      {(
                        data.payments?.reduce(
                          (sum, p) => sum + (Number(p.amount) || 0),
                          0,
                        ) || 0
                      ).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border bg-card text-center">
                    <p className="text-xs text-muted-foreground uppercase">
                      Unkash
                    </p>
                    <p className="text-2xl font-black text-green-500">
                      R$ {totalUnkash.toLocaleString("pt-BR")}
                    </p>
                  </div>
                </div>
              </GlassCard>

              {/* Payment History */}
              <GlassCard className="p-6">
                <h2 className="text-xl font-bold mb-4">
                  Histórico de Pagamentos
                </h2>
                {data.payments?.length ? (
                  <div className="space-y-3">
                    {data.payments.map((payment: any) => (
                      <div
                        key={payment.id}
                        className="p-4 rounded-xl border bg-card flex justify-between items-center"
                      >
                        <div>
                          <p className="font-medium">
                            R$ {Number(payment.amount).toLocaleString("pt-BR")}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {payment.events?.event_name || "Pagamento"}
                            {payment.payment_method &&
                              ` • ${payment.payment_method}`}
                          </p>
                        </div>
                        <Badge
                          variant={
                            payment.status === "paid" ? "default" : "outline"
                          }
                        >
                          {payment.status === "paid" ? "Pago" : "Pendente"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">
                    Nenhum pagamento registrado.
                  </p>
                )}
              </GlassCard>
            </TabsContent>

            {/* Unkash Tab */}
            <TabsContent value="unkash" className="mt-6">
              <GlassCard className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-2xl font-bold">Unkash</h2>
                    <p className="text-muted-foreground">
                      Poupança e investimentos do DJ
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {dj.unkash_enabled && (
                      <Button
                        onClick={() => setAddUnkashDialogOpen(true)}
                        size="sm"
                        variant="outline"
                      >
                        <Plus className="w-4 h-4 mr-2" /> Adicionar
                      </Button>
                    )}
                    <Button
                      onClick={handleToggleUnkash}
                      disabled={unkashLoading}
                      variant={dj.unkash_enabled ? "default" : "outline"}
                    >
                      {dj.unkash_enabled ? "✓ Ativado" : "Ativar Unkash"}
                    </Button>
                  </div>
                </div>
                {dj.unkash_enabled && (
                  <>
                    <div className="bg-primary/10 p-8 rounded-3xl text-center mb-6">
                      <p className="text-sm uppercase tracking-widest mb-2">
                        Saldo Acumulado
                      </p>
                      <p className="text-5xl font-black text-primary">
                        R$ {totalUnkash.toLocaleString("pt-BR")}
                      </p>
                    </div>
                    {data.unkash?.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-semibold text-sm text-muted-foreground uppercase">
                          Histórico
                        </h3>
                        {data.unkash.map((item: any) => (
                          <div
                            key={item.id}
                            className="p-3 rounded-lg border bg-card flex justify-between items-center"
                          >
                            <div>
                              <p className="font-medium">
                                R$ {Number(item.amount).toLocaleString("pt-BR")}
                              </p>
                              {item.notes && (
                                <p className="text-xs text-muted-foreground">
                                  {item.notes}
                                </p>
                              )}
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {safeFormatDate(item.created_at, "dd/MM/yyyy")}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </GlassCard>
            </TabsContent>
          </Tabs>
        </div>

        {/* Modals e Dialogs */}
        <MediaUploadDialog
          open={uploadMediaDialogOpen}
          onOpenChange={setUploadMediaDialogOpen}
          djId={id!}
          djName={djName}
          onSuccess={refetch}
        />
        <ShareMediaDialog
          open={shareMediaDialogOpen}
          onOpenChange={setShareMediaDialogOpen}
          djId={id!}
          producerId={user?.id || ""}
          djName={djName}
        />

        <Dialog
          open={editDialogOpen}
          onOpenChange={(open) => {
            if (!open) handleCloseEditDialog();
            setEditDialogOpen(open);
          }}
        >
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Editar perfil do DJ</DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Atualize as informações do perfil e salve para aplicar.
              </p>
            </DialogHeader>
            {editFormData && (
              <div className="space-y-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Nome artístico
                    </label>
                    <input
                      className="w-full rounded-lg border border-muted-foreground/20 bg-background px-3 py-2 text-sm"
                      value={editFormData.artist_name || ""}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          artist_name: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Nome completo
                    </label>
                    <input
                      className="w-full rounded-lg border border-muted-foreground/20 bg-background px-3 py-2 text-sm"
                      value={editFormData.full_name || ""}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          full_name: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      className="w-full rounded-lg border border-muted-foreground/20 bg-background px-3 py-2 text-sm"
                      value={editFormData.email || ""}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          email: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Whatsapp
                    </label>
                    <input
                      className="w-full rounded-lg border border-muted-foreground/20 bg-background px-3 py-2 text-sm"
                      value={editFormData.whatsapp || ""}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          whatsapp: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Localização
                    </label>
                    <input
                      className="w-full rounded-lg border border-muted-foreground/20 bg-background px-3 py-2 text-sm"
                      value={editFormData.location || ""}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          location: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Preço base
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      className="w-full rounded-lg border border-muted-foreground/20 bg-background px-3 py-2 text-sm"
                      value={editFormData.base_price ?? ""}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          base_price: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Avatar
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => { openImageCrop(e.target.files?.[0], "avatar"); e.currentTarget.value = ""; }}
                      className="w-full text-sm"
                    />
                    <p className="mt-2 text-xs text-muted-foreground">Arraste e ajuste o enquadramento. A prévia abaixo será salva como exibida.</p>
                    {(avatarPreview || storageAvatarUrl || dj?.avatar_url) && (
                      <img
                        src={avatarPreview || storageAvatarUrl || dj?.avatar_url}
                        alt="Prévia da foto de perfil e avatar"
                        className="mt-3 h-24 w-24 rounded-2xl border object-cover"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Imagem de fundo
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => { openImageCrop(e.target.files?.[0], "background"); e.currentTarget.value = ""; }}
                      className="w-full text-sm"
                    />
                    <p className="mt-2 text-xs text-muted-foreground">Ajuste a imagem panorâmica antes de salvar.</p>
                    {(backgroundPreview || dj?.background_image_url) && (
                      <img
                        src={backgroundPreview || dj?.background_image_url}
                        alt="Prévia do fundo do perfil"
                        className="mt-3 aspect-[16/5] w-full rounded-xl border object-cover"
                      />
                    )}
                  </div>
                </div>
              </div>
            )}

            <DialogFooter className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={handleCloseEditDialog}>
                Cancelar
              </Button>
              <Button onClick={handleSaveProfile} disabled={editLoading}>
                {editLoading ? "Salvando..." : "Salvar mudanças"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <ImageCropDialog
          open={cropDialogOpen}
          onOpenChange={(open) => {
            setCropDialogOpen(open);
            if (!open) {
              setCropSource("");
              setCropTarget(null);
            }
          }}
          imageSrc={cropSource}
          aspect={cropTarget === "background" ? 16 / 5 : 1}
          cropShape={cropTarget === "background" ? "rect" : "round"}
          title={cropTarget === "background" ? "Ajustar fundo do perfil" : "Ajustar foto de perfil e avatar"}
          onCropComplete={handleCropComplete}
        />
      </div>
    </div>
  );
}

// Subcomponentes para limpeza de código
function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 rounded-xl border bg-white/5">
      <p className="text-xs text-muted-foreground font-semibold uppercase">
        {label}
      </p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
}

function LinkCard({
  label,
  url,
  icon,
}: {
  label: string;
  url: string;
  icon: React.ReactNode;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 p-3 rounded-xl border bg-card hover:bg-accent transition-colors"
    >
      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm">{label}</p>
        <p className="text-xs text-muted-foreground truncate">{url}</p>
      </div>
      <ExternalLink className="w-4 h-4 text-muted-foreground flex-shrink-0" />
    </a>
  );
}

function SocialButton({ href, icon, label, color = "bg-primary" }: any) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`flex items-center gap-2 px-4 py-2 rounded-full ${color} text-white text-sm font-bold transition-transform hover:scale-105`}
    >
      {icon} <span>{label}</span> <ExternalLink className="w-3 h-3" />
    </a>
  );
}
