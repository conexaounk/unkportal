import { useEffect, useState } from "react";
import { ArrowUpRight, ExternalLink, FileText, Image as ImageIcon, Share2 } from "lucide-react";
import type { DjMedia, DjRecord } from "@/features/djs/lib/types";
import { loadPublicPresskit as loadWorkerPublicPresskit } from "@/features/djs/lib/djWorkerService";

type PublicDj = Pick<
  DjRecord,
  | "id"
  | "artist_name"
  | "full_name"
  | "genre"
  | "location"
  | "avatar_url"
  | "instagram_url"
  | "soundcloud_url"
>;

function getDjName(dj: PublicDj) {
  return dj.artist_name || dj.full_name;
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function PublicPresskitPage({ token }: { token: string }) {
  const [dj, setDj] = useState<PublicDj | null>(null);
  const [sharedMedia, setSharedMedia] = useState<DjMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPublicPresskit() {
      setLoading(true);
      setLoadError("");
      setDj(null);
      setSharedMedia([]);

      try {
        const result = await loadWorkerPublicPresskit(token);
        if (!active) return;
        setDj(result.dj);
        setSharedMedia(result.media);
      } catch (error) {
        console.error("Não foi possível carregar o presskit público:", error);
        if (active) setLoadError("Não foi possível carregar este presskit.");
      }
      if (active) setLoading(false);
    }

    void loadPublicPresskit();
    return () => {
      active = false;
    };
  }, [token]);

  if (loading)
    return (
      <div className="public-presskit loading-public">
        <div className="vinyl-mini">
          <div />
        </div>
        <span>Carregando presskit...</span>
      </div>
    );
  if (loadError)
    return (
      <div className="public-presskit loading-public" role="alert">
        <Share2 size={27} />
        <h2>Não foi possível abrir o presskit</h2>
        <p>{loadError}</p>
      </div>
    );
  if (!dj)
    return (
      <div className="public-presskit loading-public">
        <Share2 size={27} />
        <h2>Este link não está mais disponível</h2>
        <p>Peça um novo link à equipe UNK.</p>
      </div>
    );

  const artistName = getDjName(dj);

  return (
    <div className="public-presskit">
      <div className="public-presskit-top">
        <div className="brand-lockup">
          <div className="brand-mark">ʌ</div>
          <div>
            <strong>UNK</strong>
            <span>gestão de direcionamento</span>
          </div>
        </div>
        <span>PRESSKIT PÚBLICO · LINK TEMPORÁRIO</span>
      </div>
      <header className="public-artist-hero">
        <div className="public-artist-avatar">
          {dj.avatar_url ? (
            <img src={dj.avatar_url} alt={artistName} />
          ) : (
            <span aria-hidden="true">{getInitials(artistName)}</span>
          )}
        </div>
        <span className="hero-kicker">
          <span className="live-dot" /> ARTISTA UNK
        </span>
        <h1>{artistName}</h1>
        <p>
          {dj.genre || "DJ e artista"} · {dj.location || "Brasil"}
        </p>
        <div className="public-socials">
          {dj.instagram_url && (
            <a href={dj.instagram_url} target="_blank" rel="noreferrer">
              Instagram <ExternalLink size={13} />
            </a>
          )}
          {dj.soundcloud_url && (
            <a href={dj.soundcloud_url} target="_blank" rel="noreferrer">
              SoundCloud <ExternalLink size={13} />
            </a>
          )}
        </div>
      </header>
      <main className="public-presskit-body">
        <div className="public-section-heading">
          <div>
            <span className="eyebrow">MATERIAL OFICIAL</span>
            <h2>Presskit de {artistName}</h2>
          </div>
          <span>{sharedMedia.length} arquivos</span>
        </div>
        {sharedMedia.length ? (
          <div className="public-media-grid">
            {sharedMedia.map((item) => (
              <a
                className="public-media-item"
                href={item.file_url}
                target="_blank"
                rel="noreferrer"
                key={item.id}
              >
                {item.file_type === "image" ? (
                  <img src={item.file_url} alt={item.file_name} />
                ) : (
                  <div className="media-file-icon">
                    <FileText size={28} />
                  </div>
                )}
                <div>
                  <strong>{item.file_name}</strong>
                  <span>
                    Baixar material <ArrowUpRight size={13} />
                  </span>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="dj-empty">
            <ImageIcon size={25} />
            <strong>Materiais em preparação</strong>
            <span>O presskit ainda está sendo atualizado.</span>
          </div>
        )}
      </main>
      <footer className="public-footer">
        Material distribuído pela <strong>UNK</strong> · direcionamento de cena e música eletrônica
      </footer>
    </div>
  );
}
