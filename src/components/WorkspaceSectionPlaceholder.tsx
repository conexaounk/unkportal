import { WorkspacePage } from "@/components/WorkspaceHome";

export function WorkspaceSectionPlaceholder({ title }: { title: string }) {
  return (
    <WorkspacePage activeNav={title}>
      <section className="p-5 text-zinc-100 sm:p-8">
        <div className="mx-auto max-w-3xl rounded-[28px] border border-white/10 bg-white/[0.03] p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
            UNK WORKSPACE
          </p>
          <h1 className="mt-2 text-2xl font-semibold">{title}</h1>
          <p className="mt-2 text-sm text-zinc-400">Esta área ainda não está disponível.</p>
        </div>
      </section>
    </WorkspacePage>
  );
}
