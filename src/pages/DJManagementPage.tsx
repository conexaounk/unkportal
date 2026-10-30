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
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../integrations/supabase/client";

const emptyDjForm = {
  artist_name: "",
  full_name: "",
  genre: "",
  email: "",
  whatsapp: "",
  location: "",
  base_price: "",
};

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

export default function DJManagementPage() {
  const { user } = useAuth();
  const [djs, setDjs] = useState<DjRecord[]>([]);
  const [selectedDj, setSelectedDj] = useState<DjRecord | null>(null);
  const [tab, setTab] = useState<"overview" | "media" | "agenda" | "share">("overview");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDjId, setEditingDjId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyDjForm);
  const [events, setEvents] = useState<DjEvent[]>([]);
  const [media, setMedia] = useState<DjMedia[]>([]);
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDjs() {
      const { data, error } = await supabase
        .from("djs")
        .select("id, artist_name, full_name, genre, email, whatsapp, location, base_price, avatar_url, is_active, instagram_url, soundcloud_url, created_at")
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
      setSelectedDj(records[0] ?? null);
      setIsLoading(false);
    }

    void loadDjs();
    return () => {
      active = false;
    };
  }, []);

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
        supabase.from("dj_media").select("*").eq("dj_id", djId).order("created_at", { ascending: false }),
      ]);

      if (!active) return;
      const failedResult = [eventResult, associationResult, mediaResult].find((result) => result.error);
      if (failedResult?.error) {
        console.error("Não foi possível carregar os dados do DJ:", failedResult.error);
        setFeedback({ text: "Não foi possível carregar a agenda e as mídias do DJ.", error: true });
        return;
      }

      const directEvents = eventResult.data ?? [];
      const directEventIds = new Set(directEvents.map((event) => event.id));
      const linkedEventIds = [...new Set((associationResult.data ?? [])
        .map((association) => association.event_id)
        .filter((eventId) => !directEventIds.has(eventId)))];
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

      const associationByEventId = new Map((associationResult.data ?? []).map((association) => [association.event_id, association]));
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
      base_price: selectedDj.base_price === null ? "" : String(selectedDj.base_price),
    });
    setFeedback(null);
    setIsFormOpen(true);
  }

  async function saveDj(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const digits = form.whatsapp.replace(/\D/g, "");
    const payload = {
      artist_name: form.artist_name.trim() || null,
      full_name: form.full_name.trim() || form.artist_name.trim(),
      email: form.email.trim(),
      genre: form.genre.trim() || null,
      whatsapp: digits ? Number(digits) : null,
      location: form.location.trim() || null,
      base_price: form.base_price ? Number(form.base_price) : null,
    };

    const result = editingDjId
      ? await supabase.from("djs").update(payload).eq("id", editingDjId).select("id, artist_name, full_name, genre, email, whatsapp, location, base_price, avatar_url, is_active, instagram_url, soundcloud_url, created_at").single()
      : await supabase.from("djs").insert(payload).select("id, artist_name, full_name, genre, email, whatsapp, location, base_price, avatar_url, is_active, instagram_url, soundcloud_url, created_at").single();

    if (result.error) {
      console.error("Não foi possível salvar o cadastro do DJ:", result.error);
      setFeedback({ text: "Não foi possível salvar o cadastro do DJ.", error: true });
      return;
    }

    const savedDj = result.data;
    setDjs((current) => editingDjId
      ? current.map((dj) => dj.id === savedDj.id ? savedDj : dj)
      : [savedDj, ...current]);
    setSelectedDj(savedDj);
    setForm(emptyDjForm);
    setIsFormOpen(false);
    setTab("overview");
    setFeedback({ text: editingDjId ? "Cadastro atualizado." : "DJ cadastrado com sucesso.", error: false });
    setEditingDjId(null);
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

    setEvents((current) => [...current, data].sort((a, b) => a.event_date.localeCompare(b.event_date)));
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
    const fileType = file.type.startsWith("image/") ? "image" : file.type.startsWith("video/") ? "video" : "document";
    const category = fileType === "image" ? "presskit" : fileType === "video" ? "performance" : "other";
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
      setFeedback({ text: "Arquivo enviado, mas não foi possível registrar a mídia.", error: true });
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
    const passwordHash = Array.from(new Uint8Array(tokenHash), (byte) => byte.toString(16).padStart(2, "0")).join("");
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
      setFeedback({ text: "Não foi possível copiar o link para a área de transferência.", error: true });
    }
  }

  const visibleDjs = djs.filter((dj) => `${getDjName(dj)} ${dj.genre ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const formatMoney = (value: number | null) => value ? `R$ ${value.toLocaleString("pt-BR")}` : "Não informado";
  const formatDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

  return <div className="dj-management-page">
    <section className="management-header">
      <div><p className="eyebrow">WORKSPACE · ROSTER</p><h1>DJs</h1><p className="page-subtitle">Cadastre talentos, cuide do presskit e mantenha cada show no lugar certo.</p></div>
      <button className="primary-button" onClick={openCreateForm}><Plus size={17} /> Cadastrar DJ</button>
    </section>
    {feedback && <div className="inline-success" role={feedback.error ? "alert" : "status"} style={feedback.error ? { color: "#ff8b8b" } : undefined}>{feedback.error ? <X size={15} /> : <Check size={15} />} {feedback.text}</div>}
    <div className="dj-layout">
      <aside className="dj-roster-panel">
        <div className="roster-top"><div><span className="eyebrow">ROSTER UNK</span><strong>{djs.length} talentos</strong></div><button className="icon-button" onClick={openCreateForm} aria-label="Cadastrar DJ"><Plus size={16} /></button></div>
        <div className="inline-search dj-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar DJ" /></div>
        {isLoading ? <p role="status">Carregando roster...</p> : <div className="dj-roster-list">{visibleDjs.map((dj) => <button key={dj.id} className={`dj-roster-item ${selectedDj?.id === dj.id ? "selected" : ""}`} onClick={() => { setSelectedDj(dj); setTab("overview"); }}><div className="dj-avatar"><img src={dj.avatar_url || images.djFour} alt={getDjName(dj)} /></div><div><strong>{getDjName(dj)}</strong><span>{dj.genre || "Gênero não informado"}</span></div><span className="roster-status" /></button>)}{visibleDjs.length === 0 && <div className="dj-empty"><strong>Nenhum DJ encontrado</strong></div>}</div>}
      </aside>
      <section className="dj-detail-panel">
        {selectedDj ? <>
          <div className="dj-profile-hero">
            <div className="dj-profile-image"><img src={selectedDj.avatar_url || images.djFour} alt={getDjName(selectedDj)} /></div>
            <div className="dj-profile-copy"><span className="hero-kicker"><span className="live-dot" /> {selectedDj.is_active ? "ATIVO NO ROSTER" : "INATIVO"}</span><h2>{getDjName(selectedDj)}</h2><p>{selectedDj.genre || "Artista UNK"} · {selectedDj.location || "Localização não informada"}</p><div className="dj-profile-actions"><button className="light-button" onClick={() => setTab("share")}><Share2 size={15} /> Compartilhar presskit</button><button className="profile-secondary" onClick={openEditForm}>Editar cadastro</button></div></div>
            <div className="dj-price"><span>cachê base</span><strong>{formatMoney(selectedDj.base_price)}</strong></div>
          </div>
          <div className="dj-tabs">{(["overview", "media", "agenda", "share"] as const).map((value) => {
            const labels = { overview: "Visão geral", media: "Mídias", agenda: "Agenda", share: "Link público" };
            return <button key={value} className={tab === value ? "active" : ""} onClick={() => setTab(value)}>{labels[value]}</button>;
          })}</div>
          {tab === "overview" && <div className="dj-overview-grid">
            <div className="dj-info-card"><div className="section-heading compact"><span>Informações profissionais</span><FileText size={16} /></div><div className="info-grid"><div><span>Nome completo</span><strong>{selectedDj.full_name || "—"}</strong></div><div><span>Contato</span><strong>{selectedDj.whatsapp ?? selectedDj.email}</strong></div><div><span>E-mail</span><strong>{selectedDj.email}</strong></div><div><span>Base de trabalho</span><strong>{selectedDj.location || "—"}</strong></div></div></div>
            <div className="dj-next-card"><span className="eyebrow">PRÓXIMA AÇÃO</span><h3>Complete o presskit de {getDjName(selectedDj)}</h3><p>Adicione fotos, logo e backdrop para deixar o material pronto para produtores.</p><button className="text-button" onClick={() => setTab("media")}>Gerenciar mídias <ArrowRight size={15} /></button></div>
          </div>}
          {tab === "media" && <div className="dj-media-content">
            <div className="media-toolbar"><div><h3>Presskit e materiais</h3><p>{media.length} arquivos cadastrados · imagens, vídeos e documentos</p></div><label className="upload-button"><Upload size={15} /> Enviar mídia<input type="file" accept="image/*,video/*,.pdf,.zip" onChange={uploadMedia} /></label></div>
            {media.length ? <div className="dj-media-grid">{media.map((item) => <div className="dj-media-card" key={item.id}>{item.file_type === "image" ? <img src={item.file_url} alt={item.file_name} /> : <div className="media-file-icon"><FileText size={24} /></div>}<div><strong>{item.file_name}</strong><span>{item.category}</span></div></div>)}</div> : <div className="dj-empty"><ImageIcon size={25} /><strong>Seu presskit começa aqui</strong><span>Envie fotos, logos, vídeos e materiais do DJ.</span><label className="text-button">Escolher primeiro arquivo <Upload size={14} /><input type="file" accept="image/*,video/*,.pdf,.zip" onChange={uploadMedia} /></label></div>}
          </div>}
          {tab === "agenda" && <div className="dj-agenda-content">
            <div className="media-toolbar"><div><h3>Agenda de {getDjName(selectedDj)}</h3><p>Shows cadastrados no workspace.</p></div><CalendarPlus size={21} className="accent-icon" /></div>
            <form className="event-form" onSubmit={addEvent}><input required placeholder="Nome do evento" value={eventForm.event_name} onChange={(event) => setEventForm({ ...eventForm, event_name: event.target.value })} /><input required type="date" value={eventForm.event_date} onChange={(event) => setEventForm({ ...eventForm, event_date: event.target.value })} /><input placeholder="Local" value={eventForm.location} onChange={(event) => setEventForm({ ...eventForm, location: event.target.value })} /><input type="number" min="0" placeholder="Cachê" value={eventForm.fee} onChange={(event) => setEventForm({ ...eventForm, fee: event.target.value })} /><button className="primary-button" type="submit"><Plus size={15} /> Adicionar</button></form>
            <div className="dj-event-list">{events.length ? events.map((item) => <div className="dj-event-item" key={item.id}><div className="event-date-large"><strong>{formatDate(item.event_date).split(" ")[0]}</strong><span>{formatDate(item.event_date).split(" ")[1]}</span></div><div><strong>{item.event_name}</strong><span>{item.location || "Local a confirmar"}</span></div><div className="event-fee">{formatMoney(item.cache_value)}<small>{getStatusLabel(item.status)}</small></div></div>) : <div className="dj-empty"><CalendarDays size={25} /><strong>Agenda ainda vazia</strong><span>Cadastre o primeiro evento deste DJ.</span></div>}</div>
          </div>}
          {tab === "share" && <div className="share-panel">
            <div className="share-icon"><Share2 size={22} /></div><h3>Presskit público</h3><p>Crie um link temporário para produtores acessarem o material de {getDjName(selectedDj)}.</p>
            <div className="share-options"><span><Check size={14} /> Fotos e presskit</span><span><Check size={14} /> Link com validade de 7 dias</span></div>
            <button className="primary-button" onClick={() => void createShareLink()}><Share2 size={15} /> Gerar link seguro</button>
            {shareUrl && <div className="share-result"><div><span>Link pronto para compartilhar</span><strong>{shareUrl}</strong></div><button onClick={() => void copyShareLink()}><Copy size={15} /> {copied ? "Copiado" : "Copiar"}</button><a href={shareUrl} target="_blank" rel="noreferrer" aria-label="Abrir presskit"><ExternalLink size={15} /></a></div>}
          </div>}
        </> : !isLoading && <div className="dj-empty"><ImageIcon size={25} /><strong>Nenhum DJ cadastrado</strong><span>Cadastre um DJ para ver as informações aqui.</span><button className="primary-button" onClick={openCreateForm}><Plus size={15} /> Cadastrar DJ</button></div>}
      </section>
    </div>
    {isFormOpen && <div className="modal-backdrop"><form className="dj-form-modal" onSubmit={saveDj}>
      <div className="modal-heading"><div><span className="eyebrow">{editingDjId ? "EDITAR CADASTRO" : "NOVO CADASTRO"}</span><h2>{editingDjId ? "Editar DJ" : "Cadastrar DJ"}</h2></div><button type="button" onClick={() => setIsFormOpen(false)} aria-label="Fechar"><X size={18} /></button></div>
      <div className="form-grid"><label>Nome artístico<input value={form.artist_name} onChange={(event) => setForm({ ...form, artist_name: event.target.value })} placeholder="Ex.: Luna Salles" /></label><label>Nome completo<input required value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} /></label><label>E-mail<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label>Gênero / estilo<input value={form.genre} onChange={(event) => setForm({ ...form, genre: event.target.value })} /></label><label>WhatsApp<input type="tel" value={form.whatsapp} onChange={(event) => setForm({ ...form, whatsapp: event.target.value })} /></label><label>Localização<input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></label><label>Cachê base<input min="0" type="number" value={form.base_price} onChange={(event) => setForm({ ...form, base_price: event.target.value })} /></label></div>
      <div className="modal-actions"><button type="button" className="profile-secondary" onClick={() => setIsFormOpen(false)}>Cancelar</button><button className="primary-button" type="submit">{editingDjId ? "Salvar alterações" : "Cadastrar DJ"}</button></div>
    </form></div>}
  </div>;
}
