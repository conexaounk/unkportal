import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { ArrowRight, ArrowUpRight, Eye, EyeOff, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/features/auth/auth";
import {
  getActiveAudioConfig,
  resolveAudioPreview,
} from "@/features/settings/lib/audioConfigService";

const LOGO_URL = "/ua.branco.png";
const VINYL_URL = "/vinill.png";

type AudioConfig = {
  song_name: string;
  composer: string;
  audio_url: string;
  audio_duration?: number | null;
  trim_start?: number | null;
  trim_end?: number | null;
  volume?: number | null;
};

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

function audioTrimBounds(duration: number, config: AudioConfig | null) {
  const startPercent = Math.max(0, Math.min(100, config?.trim_start ?? 0));
  const endPercent = Math.max(0, Math.min(100, config?.trim_end ?? 100));
  if (endPercent <= startPercent) return { start: 0, end: duration };
  return {
    start: (duration * startPercent) / 100,
    end: (duration * endPercent) / 100,
  };
}

/* ---------- Toca-discos editorial (Vinil + Arco de Progresso + Tonearm) ---------- */
function TurntableDeck({
  playing,
  progress,
  onToggle,
  disabled,
  className = "",
}: {
  playing: boolean;
  progress: number;
  onToggle: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, Math.max(0, progress)) / 100) * circumference;

  return (
    <div className={`relative aspect-square select-none ${className}`}>
      {/* Arco circular de progresso ao redor do vinil */}
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute -inset-3 h-[calc(100%+1.5rem)] w-[calc(100%+1.5rem)] -rotate-90"
        aria-hidden
      >
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="0.45"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#e7e6e1"
          strokeWidth="0.7"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-200 ease-linear"
        />
      </svg>

      {/* Disco clicável */}
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-label={playing ? "Pausar disco" : "Tocar disco"}
        className="group relative h-full w-full rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/50 disabled:cursor-default"
      >
        <img
          src={VINYL_URL}
          alt=""
          draggable={false}
          className="h-full w-full rounded-full object-contain drop-shadow-[0_28px_45px_rgba(0,0,0,0.85)] transition-transform duration-300 group-hover:scale-[1.01]"
          style={{
            animation: "unk-spin 8s linear infinite",
            animationPlayState: playing ? "running" : "paused",
          }}
        />

        {/* Selo central */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex h-[27%] w-[27%] items-center justify-center rounded-full border border-white/15 bg-[#0C0D0F] shadow-inner">
            <img src={LOGO_URL} alt="UNK" className="h-[54%] w-[54%] object-contain opacity-95" />
          </div>
        </div>
      </button>

      {/* Braço / Tonearm minimalista */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-2 -top-2 hidden h-32 w-32 sm:block"
      >
        <div
          className={`origin-[78%_22%] transition-transform duration-700 ease-out ${
            playing ? "rotate-[22deg]" : "rotate-0"
          }`}
        >
          <svg viewBox="0 0 120 120" className="h-32 w-32 overflow-visible">
            {/* Base do pivô */}
            <circle
              cx="94"
              cy="26"
              r="11"
              fill="#18191D"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="1"
            />
            <circle cx="94" cy="26" r="4" fill="#dddbd6" />
            {/* Haste metálica */}
            <path
              d="M94 26 L68 74 L58 88"
              fill="none"
              stroke="#D6D3CD"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Cápsula / Agulha */}
            <rect
              x="51"
              y="84"
              width="7"
              height="13"
              rx="1.5"
              transform="rotate(36 55 90)"
              fill="#F3F1EC"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ---------- Equalizador técnico ---------- */
function Equalizer({ playing, bars = 12 }: { playing: boolean; bars?: number }) {
  return (
    <div className="flex h-5 items-end gap-[2.5px]" aria-hidden>
      {Array.from({ length: bars }).map((_, i) => (
        <motion.span
          key={i}
          className="w-[2px] bg-[#F3F1EC]"
          animate={playing ? { height: ["18%", "100%", "30%", "85%", "18%"] } : { height: "18%" }}
          transition={{
            duration: 0.95 + (i % 4) * 0.18,
            repeat: playing ? Infinity : 0,
            delay: i * 0.06,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const [audioConfig, setAudioConfig] = useState<AudioConfig | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(50);
  const [muted, setMuted] = useState(false);

  const { signIn, user, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  /* Config do áudio */
  useEffect(() => {
    let alive = true;
    let previewUrl: string | null = null;
    void getActiveAudioConfig()
      .then(async (config) => {
        if (!config) {
          if (alive) setAudioConfig(null);
          return;
        }
        const resolvedUrl = await resolveAudioPreview(config.audio_url);
        if (!alive) {
          if (resolvedUrl.startsWith("blob:")) URL.revokeObjectURL(resolvedUrl);
          return;
        }
        previewUrl = resolvedUrl.startsWith("blob:") ? resolvedUrl : null;
        setAudioConfig({
          song_name: config.song_name,
          composer: config.composer,
          audio_url: resolvedUrl,
          audio_duration: config.audio_duration,
          trim_start: config.trim_start,
          trim_end: config.trim_end,
          volume: config.volume,
        });
        if (config.volume != null) {
          setVolume(Math.round(Math.max(0, Math.min(1, config.volume)) * 100));
        }
      })
      .catch(() => alive && setAudioConfig(null));
    return () => {
      alive = false;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, []);

  /* Redireciona quando autenticado */
  useEffect(() => {
    if (!isAuthLoading && user) navigate({ to: "/", replace: true });
  }, [user, isAuthLoading, navigate]);

  /* Volume / mute */
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
      audioRef.current.muted = muted;
    }
  }, [volume, muted, audioConfig]);

  const tryPlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return false;
    try {
      await audio.play();
      return true;
    } catch {
      return false;
    }
  }, []);

  /* Autoplay; se bloqueado, toca na primeira interação */
  useEffect(() => {
    if (!audioConfig?.audio_url) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      const ok = await tryPlay();
      if (ok || cancelled) return;
      const resume = () => {
        void tryPlay();
      };
      window.addEventListener("pointerdown", resume, { once: true });
      window.addEventListener("keydown", resume, { once: true });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [audioConfig?.audio_url, tryPlay]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) await tryPlay();
    else audio.pause();
  };

  const handleSeek = (value: number[]) => {
    const audio = audioRef.current;
    if (!audio || !duration || !Number.isFinite(audio.duration)) return;
    const bounds = audioTrimBounds(audio.duration, audioConfig);
    audio.currentTime = bounds.start + (value[0] / 100) * duration;
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUsername(e.target.value.replace(/@unk(\.com)?/i, "").trim());
    if (formError) setFormError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (!username || !password) {
      setFormError("Preencha usuário e senha para continuar.");
      return;
    }

    setIsLoading(true);
    setFormError("");
    try {
      const email = username.includes("@") ? username : `${username}@unk.com`;
      const { error } = await signIn(email, password);
      if (error) {
        setFormError(typeof error === "string" ? error : "Usuário ou senha inválidos.");
        toast.error("Acesso negado", { description: "Verifique seu usuário e sua senha." });
        setIsLoading(false);
      }
    } catch {
      setIsLoading(false);
      setFormError("Falha na autenticação. Tente novamente.");
      toast.error("Erro", { description: "Falha na autenticação. Tente novamente." });
    }
  };

  const progress = duration ? (currentTime / duration) * 100 : 0;
  const songName = audioConfig?.song_name || "Portal UNK";
  const composer = audioConfig?.composer || "Sound System";

  return (
    <div className="unk-motion relative min-h-[100dvh] bg-[#F3F1EC] font-sans text-[#111215] selection:bg-[#111215] selection:text-[#F3F1EC]">
      <style>{`
        @keyframes unk-spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) {
          .unk-motion * { animation: none !important; }
        }
      `}</style>

      {audioConfig?.audio_url && (
        <audio
          ref={audioRef}
          src={audioConfig.audio_url}
          preload="auto"
          crossOrigin="anonymous"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={(e) => {
            const audio = e.currentTarget;
            const bounds = audioTrimBounds(audio.duration, audioConfig);
            if (audio.currentTime >= bounds.end) {
              audio.currentTime = bounds.start;
              void tryPlay();
              return;
            }
            setCurrentTime(Math.max(audio.currentTime - bounds.start, 0));
          }}
          onLoadedMetadata={(e) => {
            const audio = e.currentTarget;
            const bounds = audioTrimBounds(audio.duration, audioConfig);
            audio.currentTime = bounds.start;
            setCurrentTime(0);
            setDuration(bounds.end - bounds.start);
          }}
          onError={() => setIsPlaying(false)}
        />
      )}

      {/* ====== CABEÇALHO / DECK COMPACTO NO MOBILE & TABLET ====== */}
      <header className="relative overflow-hidden border-b border-[#111215]/15 bg-[#0C0D0F] px-5 py-4 text-[#F3F1EC] lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <button
              type="button"
              onClick={togglePlay}
              disabled={!audioConfig}
              aria-label={isPlaying ? "Pausar" : "Tocar"}
              className="relative h-12 w-12 shrink-0 rounded-full"
            >
              <img
                src={VINYL_URL}
                alt=""
                className="h-full w-full rounded-full object-contain"
                style={{
                  animation: "unk-spin 8s linear infinite",
                  animationPlayState: isPlaying ? "running" : "paused",
                }}
              />
              <span className="absolute inset-0 m-auto flex h-4 w-4 items-center justify-center rounded-full bg-[#0C0D0F]">
                <img src={LOGO_URL} alt="" className="h-2.5 w-2.5 object-contain" />
              </span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
                  {isPlaying ? "ON AIR" : "STANDBY"}
                </span>
                <Equalizer playing={isPlaying} bars={5} />
              </div>
              <p className="truncate text-sm font-medium tracking-tight">{songName}</p>
              <p className="truncate font-mono text-[11px] text-white/50">{composer}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "Ativar som" : "Silenciar"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:text-white"
            >
              {muted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={togglePlay}
              disabled={!audioConfig}
              aria-label={isPlaying ? "Pausar" : "Tocar"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F1EC] text-[#0C0D0F] transition active:scale-95 disabled:opacity-40"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>
          </div>
        </div>

        {/* Barra de progresso fina na base do deck mobile */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
          <div
            className="h-full bg-[#F3F1EC] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      {/* ====== LAYOUT SPLIT-SCREEN EDITORIAL ====== */}
      <main className="grid min-h-[calc(100dvh-81px)] grid-cols-1 lg:min-h-[100dvh] lg:grid-cols-[1.08fr_0.92fr]">
        {/* LADO ESQUERDO: DECK ANALÓGICO ESCURO (DESKTOP) */}
        <section
          aria-label="Player de música"
          className="relative hidden flex-col justify-between overflow-hidden bg-[#0C0D0F] p-10 text-[#F3F1EC] xl:p-14 lg:flex"
        >
          {/* Marca d'água tipográfica sutil */}
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-10 -left-6 select-none font-sans text-[13rem] font-black leading-none tracking-tighter text-white/[0.025]"
          ></div>

          {/* Barra superior técnica */}
          <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-5 font-mono text-[11px] uppercase tracking-[0.22em] text-white/50">
            <div className="flex items-center gap-3">
              <img src={LOGO_URL} alt="UNK" className="h-5 w-auto object-contain opacity-90" />
              <span>UNK</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isPlaying ? "bg-emerald-400" : "bg-white/30"
                }`}
              />
              <span>{isPlaying ? "REPRODUZINDO" : "PAUSADO"}</span>
            </div>
          </div>

          {/* Centro: Vinil com arco de progresso e braço */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="relative z-10 my-auto flex flex-col items-center py-8"
          >
            <TurntableDeck
              playing={isPlaying}
              progress={progress}
              onToggle={togglePlay}
              disabled={!audioConfig}
              className="w-[min(27vw,21.5rem)]"
            />
          </motion.div>

          {/* Console inferior estruturado */}
          <div className="relative z-10 border-t border-white/10 pt-6">
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/40">
                  FAIXA EM DESTAQUE
                </p>
                <h2 className="mt-1 truncate text-xl font-semibold tracking-tight text-[#F3F1EC]">
                  {songName}
                </h2>
                <p className="truncate text-sm text-white/55">{composer}</p>
              </div>
              <Equalizer playing={isPlaying} />
            </div>

            {/* Scrubber */}
            <div className="mt-5 space-y-2">
              <Slider
                value={[progress]}
                max={100}
                step={0.1}
                onValueChange={handleSeek}
                disabled={!audioConfig}
                aria-label="Progresso da música"
              />
              <div className="flex justify-between font-mono text-[11px] tabular-nums text-white/45">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Controles táteis */}
            <div className="mt-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  disabled={!audioConfig}
                  aria-label={isPlaying ? "Pausar" : "Tocar"}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F1EC] text-[#0C0D0F] transition hover:bg-white active:scale-95 disabled:opacity-40"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  )}
                </button>
                <span className="font-mono text-xs uppercase tracking-widest text-white/50">
                  {isPlaying ? "Pausar áudio" : "Ouvir prévia"}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? "Ativar som" : "Silenciar"}
                  className="flex h-8 w-8 items-center justify-center text-white/60 transition hover:text-white"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <div className="w-24">
                  <Slider
                    value={[muted ? 0 : volume]}
                    max={100}
                    step={1}
                    onValueChange={(v) => {
                      setVolume(v[0]);
                      setMuted(v[0] === 0);
                    }}
                    aria-label="Volume"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* LADO DIREITO: CONSOLE EDITORIAL DE LOGIN */}
        <section className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-14 lg:py-10 xl:px-20">
          {/* Topo editorial */}
          <div className="flex items-center justify-between border-b border-[#111215]/12 pb-5">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#111215]">
              PORTAL UNK
            </span>
          </div>

          {/* Formulário central */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mx-auto my-auto w-full max-w-[400px] py-10"
          >
            <div className="mb-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#111215]/50">
                Acesso restrito // Management
              </p>
              <h1 className="mt-2.5 text-3xl font-bold tracking-[-0.03em] text-[#111215] sm:text-4xl">
                Entrar no Portal
              </h1>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate autoComplete="on">
              <div className="space-y-2">
                <label
                  htmlFor="login-user"
                  className="block font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#111215]/70"
                >
                  Usuário
                </label>
                <div className="flex items-center rounded-lg border border-[#111215]/20 bg-white px-3.5 transition focus-within:border-[#111215] focus-within:ring-2 focus-within:ring-[#111215]/10">
                  <input
                    id="login-user"
                    name="username"
                    type="text"
                    inputMode="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="seu.usuario"
                    value={username}
                    onChange={handleUsernameChange}
                    className="h-12 min-w-0 flex-1 border-0 bg-transparent text-[15px] text-[#111215] shadow-none outline-none ring-0 placeholder:text-[#111215]/30 focus:border-0 focus:shadow-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
                  />
                  <span className="select-none border-l border-[#111215]/10 pl-3 font-mono text-xs text-[#111215]/50">
                    @unk.com
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="login-pass"
                  className="block font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#111215]/70"
                >
                  Senha
                </label>
                <div className="flex items-center rounded-lg border border-[#111215]/20 bg-white pl-3.5 pr-1.5 transition focus-within:border-[#111215] focus-within:ring-2 focus-within:ring-[#111215]/10">
                  <input
                    id="login-pass"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (formError) setFormError("");
                    }}
                    className="h-12 min-w-0 flex-1 border-0 bg-transparent text-[15px] text-[#111215] shadow-none outline-none ring-0 placeholder:text-[#111215]/30 focus:border-0 focus:shadow-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    className="flex h-9 w-9 items-center justify-center rounded-md text-[#111215]/45 transition hover:bg-[#111215]/5 hover:text-[#111215]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-600/25 bg-red-600/8 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="group flex h-12 w-full items-center justify-center gap-2.5 rounded-lg bg-[#111215] text-sm font-semibold tracking-wide text-[#F3F1EC] transition hover:bg-[#23252C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111215] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <Spinner className="h-4 w-4 text-[#F3F1EC]" />
                ) : (
                  <>
                    <span>Acessar conta</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>
          </motion.div>

          {/* Rodapé editorial */}
          <div className="flex items-center justify-between border-t border-[#111215]/12 pt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#111215]/45">
            <span>UNK ARTIST</span>
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              ONLINE
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
