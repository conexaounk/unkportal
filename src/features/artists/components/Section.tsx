import type { ReactNode } from "react";

export function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#111217] p-5 text-slate-100 shadow-lg shadow-black/10">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-400">{description}</p>}
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

export function ComingSoon({ title, stage }: { title: string; stage: number }) {
  return (
    <Section
      title={title}
      description={`Esta seção será construída na etapa ${stage} da reconstrução.`}
    />
  );
}
