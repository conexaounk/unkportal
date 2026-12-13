import type { ChangeEvent, Dispatch, FormEvent, SetStateAction } from "react";
import { Image as ImageIcon, Upload, X } from "lucide-react";
import type { DjForm, ImageCrop, ImageDimensions } from "../lib/model";
import { avatarAspectRatio, backgroundAspectRatio, getCropImageStyle } from "../lib/model";

export function DjFormModal({
  editingDjId,
  form,
  setForm,
  isSavingDj,
  feedback,
  avatarFile,
  backgroundFile,
  avatarPreview,
  backgroundPreview,
  avatarCrop,
  setAvatarCrop,
  backgroundCrop,
  setBackgroundCrop,
  avatarDimensions,
  setAvatarDimensions,
  backgroundDimensions,
  setBackgroundDimensions,
  onClose,
  onSave,
  onImageChange,
}: {
  editingDjId: string | null;
  form: DjForm;
  setForm: Dispatch<SetStateAction<DjForm>>;
  isSavingDj: boolean;
  feedback: { text: string; error: boolean } | null;
  avatarFile: File | null;
  backgroundFile: File | null;
  avatarPreview: string;
  backgroundPreview: string;
  avatarCrop: ImageCrop;
  setAvatarCrop: Dispatch<SetStateAction<ImageCrop>>;
  backgroundCrop: ImageCrop;
  setBackgroundCrop: Dispatch<SetStateAction<ImageCrop>>;
  avatarDimensions: ImageDimensions;
  setAvatarDimensions: Dispatch<SetStateAction<ImageDimensions>>;
  backgroundDimensions: ImageDimensions;
  setBackgroundDimensions: Dispatch<SetStateAction<ImageDimensions>>;
  onClose: () => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onImageChange: (event: ChangeEvent<HTMLInputElement>, target: "avatar" | "background") => void;
}) {
  return (
    <div className="modal-backdrop">
      <form className="dj-form-modal dj-form-modal-modern" onSubmit={onSave}>
        <div className="modal-heading">
          <div>
            <span className="eyebrow">{editingDjId ? "EDITAR CADASTRO" : "NOVO CADASTRO"}</span>
            <h2>{editingDjId ? "Editar DJ" : "Cadastrar DJ"}</h2>
            <p>Organize o perfil, os contatos e a identidade visual do artista.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" disabled={isSavingDj}>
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
                {avatarFile ? "Trocar imagem" : avatarPreview ? "Substituir foto" : "Escolher foto"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  onChange={(event) => onImageChange(event, "avatar")}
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
                      setAvatarCrop((current) => ({ ...current, zoom: Number(event.target.value) }))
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
                      setAvatarCrop((current) => ({ ...current, x: Number(event.target.value) }))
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
                      setAvatarCrop((current) => ({ ...current, y: Number(event.target.value) }))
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
                  onChange={(event) => onImageChange(event, "background")}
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
            onClick={onClose}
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
  );
}
