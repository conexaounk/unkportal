import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Pause,
  Play,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/contexts/AuthContext';
import { getActiveAudioConfig } from '@/services/audioConfigService';

const LOGO_URL = '/ua.branco.png';
const VINYL_URL = '/vinill.png';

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
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

function audioTrimBounds(duration: number, config: AudioConfig | null) {
  const startPercent = Math.max(0, Math.min(100, config?.trim_start ?? 0));
  const endPercent = Math.max(0, Math.min(100, config?.trim_end ?? 100));
  if (endPercent <= startPercent) return { start: 0, end: duration };
  return { start: duration * startPercent / 100, end: duration * endPercent / 100 };
}

/* ---------- Vinil girando (pausa mantendo a posição) ---------- */
function Vinyl({ playing, className = '' }: { playing: boolean; className?: string }) {
  return (
    <div className={`relative aspect-square ${className}`}>
      {/* brilho */}
      <div
        aria-hidden
        className={`absolute -inset-6 rounded-full bg-gradient-to-tr from-violet-600/40 via-fuchsia-500/20 to-cyan-400/30 blur-3xl transition-opacity duration-700 ${
          playing ? 'opacity-100' : 'opacity-40'
        }`}
      />
      <img
        src={VINYL_URL}
        alt=""
        draggable={false}
        className="relative h-full w-full select-none object-contain drop-shadow-[0_24px_40px_rgba(0,0,0,0.7)]"
        style={{
          animation: 'unk-spin 6s linear infinite',
          animationPlayState: playing ? 'running' : 'paused',
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex h-[28%] w-[28%] items-center justify-center rounded-full border border-white/10 bg-zinc-950 shadow-inner">
          <img src={LOGO_URL} alt="UNK" className="h-[58%] w-[58%] object-contain opacity-90" />
        </div>
      </div>
    </div>
  );
}

/* ---------- Equalizador ---------- */
function Equalizer({ playing, bars = 14 }: { playing: boolean; bars?: number }) {
  return (
    <div className="flex h-8 items-end gap-[3px]" aria-hidden>
      {Array.from({ length: bars }).map((_, i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-gradient-to-t from-violet-500 to-cyan-300"
          animate={playing ? { height: ['20%', '100%', '35%', '80%', '20%'] } : { height: '20%' }}
          transition={{
            duration: 1.1 + (i % 4) * 0.2,
            repeat: playing ? Infinity : 0,
            delay: i * 0.07,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState('');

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
    getActiveAudioConfig()
      .then((config) => {
        if (!alive) return;
        setAudioConfig(
          config
            ? {
                song_name: config.song_name,
                composer: config.composer,
                audio_url: config.audio_url,
                audio_duration: config.audio_duration,
                trim_start: config.trim_start,
                trim_end: config.trim_end,
                volume: config.volume,
              }
            : null,
        );
        if (config?.volume != null) setVolume(Math.round(Math.max(0, Math.min(1, config.volume)) * 100));
      })
      .catch(() => alive && setAudioConfig(null));
    return () => {
      alive = false;
    };
  }, []);

  /* Redireciona quando autenticado */
  useEffect(() => {
    if (!isAuthLoading && user) navigate('/dashboard', { replace: true });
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
      return false; // autoplay bloqueado pelo navegador
    }
  }, []);

  /* Autoplay; se bloqueado, toca na primeira interação do usuário */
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
      window.addEventListener('pointerdown', resume, { once: true });
      window.addEventListener('keydown', resume, { once: true });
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
    setUsername(e.target.value.replace(/@unk(\.com)?/i, '').trim());
    if (formError) setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (!username || !password) {
      setFormError('Preencha usuário e senha para continuar.');
      return;
    }

    setIsLoading(true);
    setFormError('');
    try {
      const email = username.includes('@') ? username : `${username}@unk.com`;
      const { error } = await signIn(email, password);
      if (error) {
        setFormError(typeof error === 'string' ? error : 'Usuário ou senha inválidos.');
        toast.error('Acesso negado', { description: 'Verifique seu usuário e sua senha.' });
        setIsLoading(false);
      } else {
        toast.success('Acesso concedido', { description: 'Bem-vindo ao Portal UNK' });
      }
    } catch {
      setIsLoading(false);
      setFormError('Falha na autenticação. Tente novamente.');
      toast.error('Erro', { description: 'Falha na autenticação. Tente novamente.' });
    }
  };

  const progress = duration ? (currentTime / duration) * 100 : 0;
  const songName = audioConfig?.song_name || 'Portal UNK';
  const composer = audioConfig?.composer || 'Sound System';

  /* ---------- Formulário (usado em todas as telas) ---------- */
  const form = (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="login-user" className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          Usuário
        </label>
        <div className="group flex items-center rounded-xl border border-white/10 bg-white/[0.04] transition focus-within:border-violet-400/70 focus-within:bg-white/[0.07] focus-within:ring-4 focus-within:ring-violet-500/15">
          <User className="ml-4 h-4 w-4 shrink-0 text-zinc-500 transition group-focus-within:text-violet-300" />
          <input
            id="login-user"
            type="text"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="seu.usuario"
            value={username}
            onChange={handleUsernameChange}
            className="h-12 min-w-0 flex-1 bg-transparent px-3 text-base text-white placeholder:text-zinc-600 focus:outline-none"
          />
          <span className="pr-4 text-sm text-zinc-500">@unk.com</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="login-pass" className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          Senha
        </label>
        <div className="group flex items-center rounded-xl border border-white/10 bg-white/[0.04] transition focus-within:border-violet-400/70 focus-within:bg-white/[0.07] focus-within:ring-4 focus-within:ring-violet-500/15">
          <Lock className="ml-4 h-4 w-4 shrink-0 text-zinc-500 transition group-focus-within:text-violet-300" />
          <input
            id="login-pass"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (formError) setFormError('');
            }}
            className="h-12 min-w-0 flex-1 bg-transparent px-3 text-base text-white placeholder:text-zinc-600 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            className="mr-1 flex h-10 w-10 items-center justify-center rounded-lg text-zinc-500 transition hover:text-white"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {formError && (
        <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="group relative flex h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-[#3b2eadec] text-base font-semibold text-white shadow-none transition-colors hover:bg-[#3327d3ec] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isLoading ? (
          <Spinner className="h-5 w-5 text-white" />
        ) : (
          <>
            <span>Entrar</span>
            <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
          </>
        )}
      </button>

      <p className="pt-1 text-center text-sm">
        <Link
          to="/estrategia-artistica"
          className="text-zinc-400 underline-offset-4 transition hover:text-violet-300 hover:underline"
        >
          Estratégia e Direcionamento Artístico
        </Link>
      </p>
    </form>
  );

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-[#08080b] font-sans text-white">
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

      {/* Fundo */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-violet-700/25 blur-[120px]" />
        <div className="absolute -bottom-48 -right-32 h-[32rem] w-[32rem] rounded-full bg-cyan-500/15 blur-[120px]" />
        <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-fuchsia-600/10 blur-[100px]" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />
      </div>

      <main className="unk-motion relative z-10 mx-auto grid min-h-[100dvh] w-full max-w-6xl grid-cols-1 items-center gap-10 px-5 pb-28 pt-8 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20 lg:px-10 lg:pb-8">
        {/* ====== Lado esquerdo: player (desktop) ====== */}
        <motion.section
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="hidden flex-col items-center lg:flex"
          aria-label="Player de música"
        >
          <div className="mb-8 flex items-center gap-2 self-start text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
            <span className={`h-2 w-2 rounded-full ${isPlaying ? 'animate-pulse bg-emerald-400' : 'bg-zinc-600'}`} />
            Tocando agora
          </div>

          <Vinyl playing={isPlaying} className="w-[min(30vw,22rem)]" />

          <div className="mt-10 w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">{songName}</h2>
                <p className="truncate text-sm text-zinc-400">{composer}</p>
              </div>
              <Equalizer playing={isPlaying} />
            </div>

            <div className="mt-4 space-y-1.5">
              <Slider
                value={[progress]}
                max={100}
                step={0.1}
                onValueChange={handleSeek}
                disabled={!audioConfig}
                aria-label="Progresso da música"
              />
              <div className="flex justify-between font-mono text-[11px] text-zinc-500">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Ativar som' : 'Silenciar'}
                className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                {muted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>

              <button
                type="button"
                onClick={togglePlay}
                disabled={!audioConfig}
                aria-label={isPlaying ? 'Pausar' : 'Tocar'}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 active:scale-95 disabled:opacity-40"
              >
                {isPlaying ? <Pause className="h-6 w-6 fill-current" /> : <Play className="ml-0.5 h-6 w-6 fill-current" />}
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
        </motion.section>

        {/* ====== Lado direito: login ====== */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mx-auto w-full max-w-md"
        >
          <div className="rounded-3xl border border-white/10 bg-zinc-900/60 p-6 shadow-2xl backdrop-blur-2xl sm:p-8">
            {/* Mobile / tablet: vinil compacto */}
            <div className="mb-6 flex flex-col items-center lg:hidden">
              <Vinyl playing={isPlaying} className="w-32 sm:w-40" />
            </div>

            <div className="mb-6 text-center lg:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-violet-300">Portal UNK</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Dê o <span className="bg-gradient-to-r from-violet-400 to-cyan-300 bg-clip-text text-transparent">play</span> na sua conta
              </h1>
              <p className="mt-2 text-sm text-zinc-400">Entre para gerenciar DJs, eventos e a sua agenda.</p>
            </div>

            {form}
          </div>

          <p className="mt-6 hidden items-center justify-center gap-2 text-[11px] uppercase tracking-widest text-zinc-600 lg:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Sistema online
          </p>
        </motion.section>
      </main>

      {/* ====== Mini player fixo (mobile / tablet) ====== */}
      <div className="hidden fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-md items-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/85 p-2.5 pr-3 shadow-2xl backdrop-blur-xl">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-violet-600 to-cyan-400">
            <img src={LOGO_URL} alt="" className="h-full w-full object-contain p-2" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{songName}</p>
            <p className="truncate text-xs text-zinc-400">{composer}</p>
          </div>
          <Equalizer playing={isPlaying} bars={6} />
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Ativar som' : 'Silenciar'}
            className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={togglePlay}
            disabled={!audioConfig}
            aria-label={isPlaying ? 'Pausar' : 'Tocar'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black disabled:opacity-40"
          >
            {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
          </button>
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10"
          >
            <div className="h-full bg-gradient-to-r from-violet-500 to-cyan-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
