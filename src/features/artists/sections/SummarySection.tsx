import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  CircleDollarSign,
  ClipboardList,
  FileSignature,
  FileText,
  Flag,
  Rocket,
  type LucideIcon,
} from "lucide-react";
import { artistsQuery } from "../hooks/useArtists";
import { journeySteps } from "../lib/journey";
import { intakeStatusLabels } from "../lib/types";
import { Section } from "../components/Section";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const nextStep = [
  "Aguardar o artista responder o pré-cadastro.",
  "Ler as respostas e montar a proposta comercial.",
  "Acompanhar a resposta do artista à proposta.",
  "Conferir o pagamento e ativar o contrato.",
  "Liberar o portal: dossiê, studio e conteúdo.",
  "Manter dossiê, studio e conteúdo atualizados.",
];

type Item = {
  icon: LucideIcon;
  title: string;
  detail: string;
  tag: string;
  tone: "done" | "pending";
};

export function SummarySection({ intakeId }: { intakeId: string }) {
  const { data } = useSuspenseQuery(artistsQuery);
  const a = data.find((x) => x.id === intakeId);
  if (!a) return null;

  const items: Item[] = [
    {
      icon: Flag,
      title: "Etapa da jornada",
      detail: journeySteps[a.stage],
      tag: `${a.stage + 1}/${journeySteps.length}`,
      tone: "done",
    },
    {
      icon: ClipboardList,
      title: "Pré-cadastro",
      detail: `${intakeStatusLabels[a.status] ?? a.status} · respondido em ${formatDate(a.submitted_at)}`,
      tag: a.submitted_at ? "Recebido" : "Aguardando",
      tone: a.submitted_at ? "done" : "pending",
    },
    {
      icon: FileText,
      title: "Proposta",
      detail: a.proposal
        ? `${a.proposal.title} · v${a.proposal.version} · ${formatCurrency(Number(a.proposal.total))}`
        : "Ainda não criada",
      tag: a.proposal ? a.proposal.status : "Pendente",
      tone: a.proposal ? "done" : "pending",
    },
    {
      icon: FileSignature,
      title: "Contrato",
      detail: a.contract
        ? `${formatDate(a.contract.starts_on)} até ${formatDate(a.contract.ends_on)}`
        : "Sem contrato",
      tag: a.contract ? a.contract.status : "Pendente",
      tone: a.contract ? "done" : "pending",
    },
    {
      icon: Rocket,
      title: "Portal do artista",
      detail: a.workspace_released_at
        ? `Liberado em ${formatDate(a.workspace_released_at)}`
        : "Ainda não liberado",
      tag: a.workspace_released_at ? "Ativo" : "Pendente",
      tone: a.workspace_released_at ? "done" : "pending",
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Section title="Atividade" description="Linha do tempo do artista na UNK.">
        <ol className="space-y-3">
          {items.map(({ icon: Icon, title, detail, tag, tone }) => (
            <li
              key={title}
              className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[.04] p-4"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-slate-100">
                <Icon size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">{title}</p>
                <p className="mt-0.5 text-sm text-slate-400">{detail}</p>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                  tone === "done"
                    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                    : "border-amber-400/30 bg-amber-400/10 text-amber-300",
                )}
              >
                {tag}
              </span>
            </li>
          ))}
        </ol>
      </Section>
      <Section title="Próximo passo" description={nextStep[a.stage]}>
        {a.stage === 3 && !a.contract && (
          <Button asChild size="sm">
            <Link to="/admin/artistas/$intakeId/contrato" params={{ intakeId }}>
              <CircleDollarSign size={15} className="mr-2" />
              Confirmar pagamento
            </Link>
          </Button>
        )}
      </Section>
    </div>
  );
}
