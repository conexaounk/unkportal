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
    <section className="rounded-2xl border border-border bg-card p-5 text-card-foreground">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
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
