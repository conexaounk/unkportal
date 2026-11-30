import { z } from "zod";
import { normalizeDossier, type Dossier } from "./artist-program";
import { answerLabel, answerText } from "./answers";
import type { AnswersData } from "../hooks/useAnswers";

export const dossierInputSchema = z.object({
  intakeId: z.string().uuid(),
  answers: z
    .string()
    .trim()
    .min(20, "Forneça pelo menos 20 caracteres das respostas do questionário do artista.")
    .max(30000, "As respostas ultrapassam o limite de 30 mil caracteres."),
  extraNotes: z
    .string()
    .trim()
    .max(4000, "As observações ultrapassam 4 mil caracteres.")
    .optional(),
});

export type DossierInput = z.infer<typeof dossierInputSchema>;

const text = (max = 4000) => z.string().trim().max(max);
const prioritySchema = z.enum(["alta", "média", "baixa"]);

export const generatedDossierSchema = z.object({
  subtitle: text(180),
  city: text(120),
  genre: text(120),
  summary: text(6000),
  story: text(6000),
  positioning: text(2000),
  audience: text(2000),
  promise: text(2000),
  personality: text(2000),
  tone: text(2000),
  visualDirection: text(3000),
  avoid: text(3000),
  palette: z.array(z.object({ name: text(60), hex: text(20) })).max(6),
  diagnosis: z
    .array(
      z.object({
        title: text(140),
        current: text(1000),
        recommendation: text(1000),
        priority: prioritySchema,
      }),
    )
    .max(8),
  bios: z.array(z.object({ title: text(120), text: text(2000) })).max(5),
  actions: z
    .array(
      z.object({
        title: text(160),
        description: text(1000),
        due: text(40),
        owner: text(100),
      }),
    )
    .max(10),
  storyChapters: z
    .array(z.object({ title: text(140), show: text(800), audienceGets: text(800) }))
    .max(6),
  channels: z.array(z.object({ channel: text(80), changes: text(800), role: text(600) })).max(8),
  contentPlan: z
    .array(z.object({ day: text(60), theme: text(160), format: text(100), objective: text(600) }))
    .max(10),
  roadmap: z
    .array(z.object({ phase: text(120), deliverables: text(1000), owners: text(140) }))
    .max(6),
  metrics: z.array(z.object({ name: text(120), method: text(600), target: text(300) })).max(8),
  strategyNotes: z.object({
    management: text(1200),
    weeklyRoutine: text(1200),
    scopeLimits: text(1200),
  }),
});

export type GeneratedDossier = z.infer<typeof generatedDossierSchema>;

const str = { type: "string" } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const arr = (items: Record<string, unknown>) => ({ type: "array", items });

export const generatedDossierJsonSchema: Record<string, unknown> = obj({
  subtitle: str,
  city: str,
  genre: str,
  summary: str,
  story: str,
  positioning: str,
  audience: str,
  promise: str,
  personality: str,
  tone: str,
  visualDirection: str,
  avoid: str,
  palette: arr(obj({ name: str, hex: str })),
  diagnosis: arr(
    obj({
      title: str,
      current: str,
      recommendation: str,
      priority: { type: "string", enum: ["alta", "média", "baixa"] },
    }),
  ),
  bios: arr(obj({ title: str, text: str })),
  actions: arr(obj({ title: str, description: str, due: str, owner: str })),
  storyChapters: arr(obj({ title: str, show: str, audienceGets: str })),
  channels: arr(obj({ channel: str, changes: str, role: str })),
  contentPlan: arr(obj({ day: str, theme: str, format: str, objective: str })),
  roadmap: arr(obj({ phase: str, deliverables: str, owners: str })),
  metrics: arr(obj({ name: str, method: str, target: str })),
  strategyNotes: obj({ management: str, weeklyRoutine: str, scopeLimits: str }),
});

const FALLBACK_HEX = "#8B5CF6";

export function normalizeHex(hex: string): string {
  const clean = hex.trim();
  if (/^#[\da-f]{6}$/i.test(clean)) return clean.toUpperCase();
  if (/^#[\da-f]{3}$/i.test(clean)) {
    const [, a, b, c] = clean;
    return `#${a}${a}${b}${b}${c}${c}`.toUpperCase();
  }
  return FALLBACK_HEX;
}

export function mergeGeneratedDossier(
  current: Dossier,
  generated: GeneratedDossier,
  fallback: { artistName: string; genre: string },
): Dossier {
  const palette = generated.palette
    .filter((c) => c.name.trim())
    .map((c) => ({ name: c.name.trim(), hex: normalizeHex(c.hex) }));
  return normalizeDossier(
    {
      ...current,
      ...generated,
      artistName: current.artistName.trim() || fallback.artistName,
      genre: generated.genre.trim() || current.genre.trim() || fallback.genre,
      subtitle:
        generated.subtitle.trim() || current.subtitle || "Direção de marca & próximos movimentos",
      coverUrl: current.coverUrl,
      links: current.links,
      socialAudit: current.socialAudit,
      palette,
    },
    fallback.artistName,
  );
}

export function formatAnswersForDossier(data: AnswersData): string {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(data.answers)) {
    const formatted = answerText(value).trim();
    if (formatted) lines.push(`${answerLabel(key)}: ${formatted}`);
  }
  if (data.request?.city) lines.push(`Cidade / Estado: ${data.request.city}`);
  if (data.request?.needs.length)
    lines.push(`Serviços desejados: ${data.request.needs.join(", ")}`);
  for (const [k, v] of Object.entries(data.request?.objectives ?? {})) {
    const formatted = answerText(v).trim();
    if (formatted && !data.answers[k]) lines.push(`${answerLabel(k)}: ${formatted}`);
  }
  return lines.join("\n\n");
}
