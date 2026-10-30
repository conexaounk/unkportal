import { cn } from "@/lib/utils";
const logoUrl = '/ua.branco.png';
const discoUrl = '/vinill.png';

interface SpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg" | "xl";
}

function Spinner({ className, size = "md", ...props }: SpinnerProps) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-8 h-8",
    lg: "w-16 h-16",
    xl: "w-32 h-32",
  };

  // If size is passed via className (e.g. w-10 h-10), we rely on that, 
  // but default to size prop if no width/height classes are present.
  // However, simpler to just map sizes.

  return (
    <div
      role="status"
      aria-label="Carregando"
      className={cn("relative inline-flex items-center justify-center", sizeClasses[size], className)}
      {...props}
    >
      {/* Rotating Vinyl */}
      <div className="absolute inset-0 animate-spin" style={{ animationDuration: '2s' }}>
        <img
          src={discoUrl}
          alt="Carregando"
          className="w-full h-full object-contain"
        />
      </div>

      {/* Static Logo Center */}
      <div className="absolute inset-0 flex items-center justify-center z-10">
        <div className="w-[30%] h-[30%] bg-black rounded-full flex items-center justify-center">
          <img
            src={logoUrl}
            alt=""
            className="w-[60%] h-[60%] object-contain"
          />
        </div>
      </div>
    </div>
  );
}

export { Spinner };
