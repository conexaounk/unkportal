export const LOGO_URL = "/ua.branco.png";
export const VINYL_URL = "/vinill.png";

export function TurntableDeck({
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

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex h-[27%] w-[27%] items-center justify-center rounded-full border border-white/15 bg-[#0C0D0F] shadow-inner">
            <img src={LOGO_URL} alt="UNK" className="h-[54%] w-[54%] object-contain opacity-95" />
          </div>
        </div>
      </button>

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
            <circle
              cx="94"
              cy="26"
              r="11"
              fill="#18191D"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="1"
            />
            <circle cx="94" cy="26" r="4" fill="#dddbd6" />
            <path
              d="M94 26 L68 74 L58 88"
              fill="none"
              stroke="#D6D3CD"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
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
