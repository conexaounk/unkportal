import { describe, expect, it } from "vitest";
import { emptyDossier } from "./artist-program";
import {
  dossierInputSchema,
  generatedDossierSchema,
  mergeGeneratedDossier,
  normalizeHex,
} from "./dossier";

const VALID_ID = "65b6f0ae-a655-4ad6-8e9e-4d2142dd9125";

const sampleGenerated = generatedDossierSchema.parse({
  subtitle: "Identidade sonora noturna e presença de palco",
  city: "São Paulo, SP",
  genre: "Psytrance - OffBeat",
  summary: "Projeto autoral focado em pistas noturnas com estética minimalista e contraste alto.",
  story: "Trajetória iniciada em estúdio próprio com foco em sets autorais.",
  positioning: "Psytrance offbeat com leitura limpa e contemporânea.",
  audience: "Frequentadores de festivais e clubes de música eletrônica.",
  promise: "Energia hipnótica com identidade visual reconhecível.",
  personality: "Direto, técnico e imersivo.",
  tone: "Objetivo, sem clichês e orientado à experiência de pista.",
  visualDirection: "Tipografia sem serifa geométrica, alto contraste e espaços limpos.",
  avoid: "Evitar tons terrosos e excesso de elementos sobrepostos.",
  palette: [
    { name: "Roxo elétrico", hex: "#5037e9" },
    { name: "Grafite", hex: "#111" },
    { name: "Inválida", hex: "roxo" },
  ],
  diagnosis: [
    {
      title: "Bio e apresentação",
      current: "Bio genérica sem foco no estilo.",
      recommendation: "Destacar gênero e proposta de pista na primeira linha.",
      priority: "alta",
    },
  ],
  bios: [{ title: "Bio curta Instagram", text: "Psytrance OffBeat · Sets autorais." }],
  actions: [
    {
      title: "Atualizar bio e destaques",
      description: "Publicar bio curta e capa alinhada à paleta.",
      due: "",
      owner: "Artista",
    },
  ],
  storyChapters: [
    { title: "Bastidores", show: "Construção de basslines", audienceGets: "Proximidade" },
  ],
  channels: [{ channel: "Instagram", changes: "Unificar capas", role: "Vitrine principal" }],
  contentPlan: [
    { day: "Semana 1", theme: "Estúdio", format: "Reels", objective: "Apresentar identidade" },
  ],
  roadmap: [{ phase: "Mês 1", deliverables: "Identidade e bio", owners: "UNK + Artista" }],
  metrics: [{ name: "Salvamentos", method: "Insights semanais", target: "Crescimento constante" }],
  strategyNotes: {
    management: "Alinhamento quinzenal.",
    weeklyRoutine: "2 publicações e stories de estúdio.",
    scopeLimits: "Tráfego pago fora do escopo inicial.",
  },
});

describe("regras de geração do dossiê personalizado", () => {
  it("bloqueia respostas vazias ou curtas demais", () => {
    expect(dossierInputSchema.safeParse({ intakeId: VALID_ID, answers: "   " }).success).toBe(
      false,
    );
    expect(
      dossierInputSchema.safeParse({ intakeId: VALID_ID, answers: "pouco texto" }).success,
    ).toBe(false);
  });

  it("bloqueia respostas acima do limite de 30 mil caracteres", () => {
    const res = dossierInputSchema.safeParse({ intakeId: VALID_ID, answers: "a".repeat(30001) });
    expect(res.success).toBe(false);
  });

  it("normaliza cores hexadecimais de 3 ou 6 dígitos e aplica padrão seguro para valores inválidos", () => {
    expect(normalizeHex("#5037e9")).toBe("#5037E9");
    expect(normalizeHex("#111")).toBe("#111111");
    expect(normalizeHex("roxo")).toBe("#8B5CF6");
  });

  it("preserva capa, links e auditoria existentes ao aplicar o dossiê gerado pela IA", () => {
    const current = {
      ...emptyDossier("Loup"),
      coverUrl: "https://cdn.example.com/loup-cover.webp",
      links: [{ label: "Instagram", url: "https://instagram.com/loup", note: "Perfil oficial" }],
      socialAudit: [
        {
          piece: "Reels 01",
          metrics: "12k views",
          interpretation: "Boa retenção",
          test: "Repetir formato",
        },
      ],
    };
    const merged = mergeGeneratedDossier(current, sampleGenerated, {
      artistName: "Loup",
      genre: "Psytrance",
    });
    expect(merged.artistName).toBe("Loup");
    expect(merged.coverUrl).toBe("https://cdn.example.com/loup-cover.webp");
    expect(merged.links).toEqual(current.links);
    expect(merged.socialAudit).toEqual(current.socialAudit);
    expect(merged.palette).toEqual([
      { name: "Roxo elétrico", hex: "#5037E9" },
      { name: "Grafite", hex: "#111111" },
      { name: "Inválida", hex: "#8B5CF6" },
    ]);
    expect(merged.summary).toBe(sampleGenerated.summary);
  });
});
