import type { ChangeEvent, Dispatch, FormEventHandler, SetStateAction } from "react";
import { Check, Music2, Plus, Trash2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { AudioConfig } from "../lib/audioConfigService";
import { SettingsField } from "./SettingsField";

export function AudioSettingsPanel({
  audioConfigs,
  audioDraft,
  setAudioDraft,
  audioPreviewUrl,
  editingAudioId,
  audioEditorOpen,
  isSaving,
  isUploading,
  onStartAudioEditor,
  onSetActiveAudio,
  onRemoveAudio,
  onUploadAudio,
  onCloseEditor,
  onSaveAudio,
}: {
  audioConfigs: AudioConfig[];
  audioDraft: AudioConfig;
  setAudioDraft: Dispatch<SetStateAction<AudioConfig>>;
  audioPreviewUrl: string | null;
  editingAudioId: string | null;
  audioEditorOpen: boolean;
  isSaving: boolean;
  isUploading: boolean;
  onStartAudioEditor: (config?: AudioConfig) => void;
  onSetActiveAudio: (configId: string) => void;
  onRemoveAudio: (config: AudioConfig) => void;
  onUploadAudio: (event: ChangeEvent<HTMLInputElement>) => void;
  onCloseEditor: () => void;
  onSaveAudio: FormEventHandler<HTMLFormElement>;
}) {
  return (
    <section className="settings-card">
      <div className="settings-card-heading">
        <div>
          <h2>Áudio do login</h2>
          <p>Escolha a faixa exibida na página de acesso.</p>
        </div>
        <button className="settings-secondary" onClick={() => onStartAudioEditor()}>
          <Plus size={16} /> Adicionar faixa
        </button>
      </div>
      {audioConfigs.length ? (
        <div className="audio-config-list">
          {audioConfigs.map((config) => (
            <article
              className={`audio-config-row ${config.is_active ? "active" : ""}`}
              key={config.id}
            >
              <div className="audio-config-icon">
                <Music2 size={18} />
              </div>
              <div className="audio-config-copy">
                <strong>{config.song_name || "Faixa sem título"}</strong>
                <span>{config.composer || "Compositor não informado"}</span>
                {config.is_active && <small>Áudio atual do login</small>}
              </div>
              <div className="audio-config-actions">
                <button className="settings-secondary" onClick={() => onStartAudioEditor(config)}>
                  Editar
                </button>
                {!config.is_active && (
                  <>
                    <button
                      className="settings-secondary"
                      onClick={() => onSetActiveAudio(config.id!)}
                    >
                      Ativar
                    </button>
                    <button
                      className="settings-secondary"
                      onClick={() => onRemoveAudio(config)}
                      aria-label={`Excluir ${config.song_name || "faixa"}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="settings-empty">
          Nenhuma faixa cadastrada. Adicione uma faixa para configurar o áudio da tela de login.
        </div>
      )}
      {audioEditorOpen && (
        <form className="audio-editor" onSubmit={onSaveAudio}>
          <div className="settings-card-heading">
            <div>
              <h3>{editingAudioId ? "Editar faixa" : "Nova faixa"}</h3>
              <p>O arquivo enviado é armazenado no bucket R2 de áudio de login.</p>
            </div>
            <button type="button" className="settings-text-button" onClick={onCloseEditor}>
              Cancelar
            </button>
          </div>
          <div className="settings-form-grid">
            <SettingsField label="Nome da faixa">
              <Input
                required
                value={audioDraft.song_name}
                onChange={(event) =>
                  setAudioDraft((current) => ({ ...current, song_name: event.target.value }))
                }
              />
            </SettingsField>
            <SettingsField label="Artista / compositor">
              <Input
                value={audioDraft.composer}
                onChange={(event) =>
                  setAudioDraft((current) => ({ ...current, composer: event.target.value }))
                }
              />
            </SettingsField>
            <SettingsField label="Chave do arquivo R2">
              <Input
                required
                type="text"
                value={audioDraft.audio_url}
                onChange={(event) =>
                  setAudioDraft((current) => ({ ...current, audio_url: event.target.value }))
                }
              />
            </SettingsField>
            <SettingsField label="Volume (0–1)">
              <Input
                type="number"
                min="0"
                max="1"
                step="0.01"
                value={audioDraft.volume ?? 0.5}
                onChange={(event) =>
                  setAudioDraft((current) => ({ ...current, volume: Number(event.target.value) }))
                }
              />
            </SettingsField>
            <SettingsField label="Duração (segundos)">
              <Input
                type="number"
                min="0"
                step="0.1"
                value={audioDraft.audio_duration ?? ""}
                onChange={(event) =>
                  setAudioDraft((current) => ({
                    ...current,
                    audio_duration: event.target.value === "" ? null : Number(event.target.value),
                  }))
                }
              />
            </SettingsField>
            <SettingsField label="Início do trecho (%)">
              <Input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={audioDraft.trim_start ?? 0}
                onChange={(event) =>
                  setAudioDraft((current) => ({
                    ...current,
                    trim_start: Number(event.target.value),
                  }))
                }
              />
            </SettingsField>
            <SettingsField label="Fim do trecho (%)">
              <Input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={audioDraft.trim_end ?? 100}
                onChange={(event) =>
                  setAudioDraft((current) => ({ ...current, trim_end: Number(event.target.value) }))
                }
              />
            </SettingsField>
            <SettingsField label="Enviar arquivo">
              <span className="audio-upload-control">
                <Upload size={16} />
                <span>{isUploading ? "Enviando..." : "Selecionar arquivo de áudio"}</span>
                <input
                  type="file"
                  accept="audio/*"
                  disabled={isUploading}
                  onChange={onUploadAudio}
                />
              </span>
            </SettingsField>
          </div>
          {audioPreviewUrl && <audio className="audio-preview" controls src={audioPreviewUrl} />}
          <div className="audio-editor-footer">
            <label className="audio-active-toggle">
              <input
                type="checkbox"
                checked={audioDraft.is_active ?? false}
                onChange={(event) =>
                  setAudioDraft((current) => ({ ...current, is_active: event.target.checked }))
                }
              />{" "}
              Ativar após salvar
            </label>
            <button className="settings-save" disabled={isSaving || isUploading}>
              <Check size={16} /> {isSaving ? "Salvando..." : "Salvar faixa"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
