import type { Dispatch, FormEvent, SetStateAction, ChangeEvent } from "react";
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
  Share2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { DjEvent, DjMedia, DjRecord } from "../lib/types";
import type { DjEventForm } from "../lib/model";
import { getDjName, getStatusLabel } from "../lib/model";

export function DjProfilePanel({
  selectedDj,
  isLoading,
  tab,
  setTab,
  events,
  media,
  mediaPreviewUrls,
  eventForm,
  setEventForm,
  shareUrl,
  copied,
  onEdit,
  onCreate,
  onAddEvent,
  onUploadMedia,
  onRemoveMedia,
  onCreateShareLink,
  onCopyShareLink,
  formatMoney,
  formatDate,
}: {
  selectedDj: DjRecord | null;
  isLoading: boolean;
  tab: "overview" | "media" | "agenda" | "share";
  setTab: (tab: "overview" | "media" | "agenda" | "share") => void;
  events: DjEvent[];
  media: DjMedia[];
  mediaPreviewUrls: Record<string, string>;
  eventForm: DjEventForm;
  setEventForm: Dispatch<SetStateAction<DjEventForm>>;
  shareUrl: string;
  copied: boolean;
  onEdit: () => void;
  onCreate: () => void;
  onAddEvent: (event: FormEvent<HTMLFormElement>) => void;
  onUploadMedia: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveMedia: (item: DjMedia) => void;
  onCreateShareLink: () => void;
  onCopyShareLink: () => void;
  formatMoney: (value: number | null) => string;
  formatDate: (value: string) => string;
}) {
  return (
    <section className="unk-liquid-glass overflow-hidden rounded-[28px]">
      {selectedDj ? (
        <>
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
                  WebkitMaskImage: "linear-gradient(to right, transparent, black 40%, transparent)",
                }}
              />
            )}
            <div className="relative z-10 flex min-w-0 items-center gap-4 sm:gap-5">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-white/20 bg-zinc-900 shadow-lg sm:h-24 sm:w-24">
                {selectedDj.avatar_url ? (
                  <img
                    src={selectedDj.avatar_url}
                    alt={getDjName(selectedDj)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-zinc-800 text-xl font-bold text-white">
                    {getDjName(selectedDj)
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase()}
                  </span>
                )}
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
                  onClick={onEdit}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-zinc-100 transition hover:bg-white/[0.12]"
                >
                  <span>Editar cadastro</span>
                </button>
              </div>
            </div>
          </div>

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
                    Adicione fotos, logo e backdrop para deixar o material pronto para produtores.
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
                    onChange={onUploadMedia}
                  />
                </label>
              </div>
              {media.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {media.map((item) => (
                    <div key={item.id} className="unk-liquid-tile overflow-hidden rounded-2xl">
                      {item.file_type === "image" ? (
                        mediaPreviewUrls[item.id] ? (
                          <img
                            src={mediaPreviewUrls[item.id]}
                            alt={item.file_name}
                            className="h-32 w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-32 w-full items-center justify-center bg-white/[0.04] text-zinc-300">
                            <ImageIcon size={26} />
                          </div>
                        )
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
                        <div className="mt-3 flex items-center gap-2">
                          {mediaPreviewUrls[item.id] && (
                            <a
                              href={mediaPreviewUrls[item.id]}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-semibold text-white underline"
                            >
                              Abrir
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => void onRemoveMedia(item)}
                            className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-red-300 hover:text-red-200"
                          >
                            <Trash2 size={13} /> Excluir
                          </button>
                        </div>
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
                      onChange={onUploadMedia}
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {tab === "agenda" && (
            <div className="p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Agenda de {getDjName(selectedDj)}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">Shows cadastrados no workspace.</p>
                </div>
                <CalendarPlus size={20} className="text-zinc-300" />
              </div>
              <form
                className="mb-5 grid grid-cols-1 items-center gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_0.8fr_auto]"
                onSubmit={onAddEvent}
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
                  onChange={(event) => setEventForm({ ...eventForm, location: event.target.value })}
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
                            <span className="mt-0.5 text-[9px] font-bold uppercase">{month}</span>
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
                    <strong className="text-sm font-semibold text-white">Agenda ainda vazia</strong>
                    <span className="text-xs text-zinc-400">
                      Cadastre o primeiro evento deste DJ.
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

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
                  <Check size={14} className="text-emerald-400" /> Fotos e presskit
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check size={14} className="text-emerald-400" /> Link com validade de 7 dias
                </span>
              </div>
              <button
                type="button"
                onClick={onCreateShareLink}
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
                    onClick={onCopyShareLink}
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
              onClick={onCreate}
              className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-zinc-100 px-5 text-xs font-bold text-zinc-950 transition hover:bg-white"
            >
              <Plus size={15} />
              <span>Cadastrar DJ</span>
            </button>
          </div>
        )
      )}
    </section>
  );
}
