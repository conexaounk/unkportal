/* eslint-disable @typescript-eslint/no-explicit-any -- rodar as migrations e regenerar os tipos do Supabase. */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowRight, FileText, Plus, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../integrations/supabase/client";
import type { Tables } from "../integrations/supabase/types";
import ArtistDetailPage from "./ArtistDetailPage";

type ArtistIntake = Pick<
  Tables<"artist_intakes">,
  | "id"
  | "artist_name"
  | "genre"
  | "status"
  | "created_at"
  | "expires_at"
  | "submitted_at"
  | "artist_user_id"
> & { avatar_url: string | null };

const filters = ["Todos", "Rascunhos", "Em andamento", "Concluídos", "Revogados"];

const statusLabels: Record<string, string> = {
  draft: "Rascunho",
  in_progress: "Em andamento",
  completed: "Concluído",
  revoked: "Revogado",
};

export default function ArtistsPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState("Todos");
  const [query, setQuery] = useState("");
  const [intakes, setIntakes] = useState<ArtistIntake[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState({ artist_name: "", genre: "" });
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const loadIntakes = useCallback(async () => {
    if (!user) {
      setLoadError("Não foi possível identificar a sessão atual.");
      setIsLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("artist_intakes")
      .select("id, artist_name, genre, status, created_at, expires_at, submitted_at, artist_user_id")
      .eq("created_by", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Não foi possível carregar os pré-cadastros de artistas:", error);
      setLoadError("Não foi possível carregar os pré-cadastros. Tente novamente.");
      setIsLoading(false);
      return;
    }

    const rows = data ?? [];
    const profileIds = [...new Set(rows.map((intake) => intake.artist_user_id).filter((id): id is string => Boolean(id)))];
    let avatarByProfileId = new Map<string, string | null>();
    if (profileIds.length) {
      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("id, avatar_url")
        .in("id", profileIds);
      if (profileError) {
        console.error("Não foi possível carregar os avatares dos artistas:", profileError);
      } else {
        avatarByProfileId = new Map(profiles.map((profile) => [profile.id, profile.avatar_url]));
      }
    }

    setIntakes(rows.map((intake) => ({
      ...intake,
      avatar_url: intake.artist_user_id ? avatarByProfileId.get(intake.artist_user_id) ?? null : null,
    })));
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    void loadIntakes();
  }, [loadIntakes]);

  async function createIntake(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      setActionError("Entre na sua conta para criar um pré-cadastro.");
      return;
    }

    // A RPC gera o token e devolve { id, token }. O banco guarda só o hash,
    // então este é o único momento em que o link pode ser montado.
    const { data, error } = await (supabase as any).rpc("create_artist_intake", {
      p_artist_name: form.artist_name.trim(),
      p_genre: form.genre.trim(),
    });

    if (error || !data?.token) {
      console.error("Não foi possível criar o pré-cadastro do artista:", error);
      setActionError("Não foi possível gerar o link. Verifique os dados e sua permissão.");
      return;
    }

    setInviteLink(`${window.location.origin}/direcao/convite/${encodeURIComponent(data.token)}`);
    setCopied(false);
    setForm({ artist_name: "", genre: "" });
    setIsFormOpen(false);
    setActionError("");
    await loadIntakes();
  }

  async function copyInviteLink() {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
    } catch {
      setActionError("Não foi possível copiar automaticamente. Selecione o link e copie manualmente.");
    }
  }

  const filteredIntakes = useMemo(() => intakes.filter((intake) => {
    const matchesQuery = `${intake.artist_name} ${intake.genre}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === "Todos" || statusLabels[intake.status] === filter.replace(/s$/, "");
    return matchesQuery && matchesFilter;
  }), [filter, intakes, query]);
  const completedCount = intakes.filter((intake) => intake.status === "completed").length;
  const inProgressCount = intakes.filter((intake) => intake.status === "in_progress").length;

  if (selectedId) {
    return <ArtistDetailPage
      key={selectedId}
      intakeId={selectedId}
      onBack={() => { setSelectedId(null); void loadIntakes(); }}
    />;
  }

  if (isLoading) {
    return <div className="management-page"><p role="status">Carregando pré-cadastros de artistas...</p></div>;
  }

  if (loadError) {
    return <div className="management-page"><div className="empty-management" role="alert">{loadError}</div></div>;
  }

  return <div className="management-page artists-management-page">
    <section className="management-header">
      <div><p className="eyebrow">WORKSPACE · ARTISTAS</p><h1>Artistas</h1><p className="page-subtitle">Acompanhe os pré-cadastros e questionários de entrada dos artistas.</p></div>
      <button className="primary-button" onClick={() => { setActionError(""); setIsFormOpen(true); }}><Plus size={17} /> Novo pré-cadastro</button>
    </section>
    {actionError && <p role="alert">{actionError}</p>}
    {inviteLink && <section className="unk-program" role="status" aria-label="Link do convite">
      <span className="unk-kicker">CONVITE PRIVADO</span>
      <h3>Pré-cadastro criado. Copie o link e envie ao artista.</h3>
      <p>O link só aparece agora. Se fechar sem copiar, gere outro link para este pré-cadastro.</p>
      <input readOnly value={inviteLink} onFocus={(event) => event.currentTarget.select()} aria-label="Link do convite" />
      <div className="unk-program-toolbar">
        <button type="button" className="unk-primary" onClick={() => void copyInviteLink()}>{copied ? "Copiado" : "Copiar link"}</button>
        <button type="button" onClick={() => setInviteLink("")}>Fechar</button>
      </div>
    </section>}
    <section className="artist-management-hero">
      <div><span className="hero-kicker"><span className="live-dot" /> ENTRADA DE ARTISTAS</span><h2>Todo caminho<br /><i>começa com contexto.</i></h2><p>Organize as informações iniciais de cada artista antes de liberar o workspace.</p></div>
      <div className="hero-portrait-stack">{intakes.slice(0, 3).map((artist, index) => <div className={`artist-image ${["teal", "peach", "coral"][index]} artist-intake-monogram`} key={artist.id}>{artist.avatar_url ? <img src={artist.avatar_url} alt="" /> : artist.artist_name.slice(0, 1).toUpperCase()}</div>)}</div>
      <div className="hero-roster-stat"><strong>{intakes.length}</strong><span>pré-cadastros<br />de artistas</span></div>
    </section>
    <section className="metric-grid">
      <div className="metric-card metric-featured"><div className="metric-icon"><FileText size={18} /></div><span>Total de pré-cadastros</span><strong>{intakes.length}</strong><small>na sua conta</small></div>
      <div className="metric-card"><div className="metric-icon soft-coral"><Sparkles size={18} /></div><span>Em andamento</span><strong>{inProgressCount}</strong><small className="neutral-small">questionários iniciados</small></div>
      <div className="metric-card"><div className="metric-icon soft-peach"><FileText size={18} /></div><span>Concluídos</span><strong>{completedCount}</strong><small className="neutral-small">prontos para análise</small></div>
      <div className="metric-card"><div className="metric-icon soft-blue"><Plus size={18} /></div><span>Rascunhos</span><strong>{intakes.filter((intake) => intake.status === "draft").length}</strong><small className="neutral-small">aguardando preenchimento</small></div>
    </section>
    <div className="management-toolbar artist-toolbar">
      <div className="filter-tabs">{filters.map((item) => <button key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div>
      <div className="toolbar-actions"><div className="inline-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar artista" /></div><button className="icon-button" aria-label="Filtros"><SlidersHorizontal size={16} /></button></div>
    </div>
    <div className="artist-management-list">
      {filteredIntakes.map((intake, index) => {
        const status = statusLabels[intake.status] || intake.status;
        const expired = new Date(intake.expires_at) < new Date();
        return <div
          className="artist-management-row"
          key={intake.id}
          role="button"
          tabIndex={0}
          aria-label={`Abrir ${intake.artist_name}`}
          onClick={() => setSelectedId(intake.id)}
          onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedId(intake.id); } }}
        >
          <div className={`artist-image ${["teal", "peach", "coral", "sand"][index % 4]} artist-intake-monogram`}>{intake.avatar_url ? <img src={intake.avatar_url} alt="" /> : intake.artist_name.slice(0, 1).toUpperCase()}</div>
          <div className="artist-row-name"><strong>{intake.artist_name}</strong><span>{intake.genre}</span></div>
          <div className="artist-category"><span className="eyebrow">STATUS</span><strong>{status}</strong></div>
          <div className="artist-projects"><span className="eyebrow">CRIADO EM</span><strong>{new Date(intake.created_at).toLocaleDateString("pt-BR")}</strong></div>
          <div className="artist-next"><span className="eyebrow">VALIDADE</span><strong>{expired ? "Expirado" : new Date(intake.expires_at).toLocaleDateString("pt-BR")}</strong></div>
          <div className="artist-rating"><span>{intake.artist_user_id ? "●" : "○"}</span>{intake.artist_user_id ? "Vinculado" : "Sem conta"}</div>
          <ArrowRight size={16} className="artist-row-arrow" />
        </div>;
      })}
      {filteredIntakes.length === 0 && <div className="empty-management"><strong>Nenhum pré-cadastro encontrado</strong><span>Crie um pré-cadastro ou tente outro filtro.</span></div>}
    </div>
    <div className="artist-bottom-grid">
      <div className="roster-insight"><div className="section-heading compact"><span>Fluxo de artistas</span><Sparkles size={16} /></div><h3>Do pré-cadastro ao workspace.</h3><p>Os artistas são acompanhados por questionários de entrada. DJs e agenda continuam na área de gestão de DJs.</p></div>
      <div className="quick-actions"><div className="section-heading compact"><span>Ações rápidas</span></div><button onClick={() => { setActionError(""); setIsFormOpen(true); }}><Plus size={16} /><span>Criar pré-cadastro</span><ArrowRight size={15} /></button></div>
    </div>
    {isFormOpen && <div className="modal-backdrop"><form className="dj-form-modal" onSubmit={createIntake}>
      <div className="modal-heading"><div><span className="eyebrow">ARTISTAS · ENTRADA</span><h2>Novo pré-cadastro</h2></div><button type="button" onClick={() => setIsFormOpen(false)} aria-label="Fechar"><X size={18} /></button></div>
      <div className="form-grid"><label>Nome artístico<input required minLength={2} maxLength={120} value={form.artist_name} onChange={(event) => setForm({ ...form, artist_name: event.target.value })} /></label><label>Gênero / estilo<input required minLength={2} maxLength={120} value={form.genre} onChange={(event) => setForm({ ...form, genre: event.target.value })} /></label></div>
      <div className="modal-actions"><button type="button" className="profile-secondary" onClick={() => setIsFormOpen(false)}>Cancelar</button><button className="primary-button" type="submit">Criar rascunho</button></div>
    </form></div>}
  </div>;
}
