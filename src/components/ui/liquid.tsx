import type { ReactNode } from "react";

export function LiquidCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`unk-liquid-glass rounded-[28px] p-6 sm:p-7 ${className}`}>
      {children}
    </section>
  );
}

export function LiquidPageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="unk-liquid-glass flex flex-col justify-between gap-5 rounded-[28px] p-6 sm:flex-row sm:items-center sm:px-8 sm:py-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-400">
          {eyebrow}
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-3">{action}</div>}
    </header>
  );
}

export function LiquidBadge({
  icon,
  label,
}: {
  icon: ReactNode;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-200">
      {icon}
      {label}
    </span>
  );
}