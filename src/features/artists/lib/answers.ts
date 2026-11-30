import { questions } from "./model";

export const answerGroups = [
  {
    title: "Projeto",
    keys: ["career_stage", "career_story", "timing", "availability"],
    source: "project",
  },
  {
    title: "Identidade",
    keys: [
      "image_satisfaction",
      "logo_satisfaction",
      "not_me",
      "layout_rejection",
      "color_rejection",
      "type_rejection",
      "avoid_reason",
      "boundaries",
    ],
    source: "identity",
  },
  { title: "Objetivos", keys: ["goals", "expectations"], source: "objectives" },
  { title: "Necessidades", keys: ["obstacles", "wanted_services"], source: "needs" },
] as const;

const labels: Record<string, string> = {
  genre: "Gênero musical",
  city: "Cidade",
  city_state: "Cidade / estado",
  story: "História do projeto",
  audience: "Público",
  references: "Referências",
  investment_range: "Faixa de investimento",
  description: "Descrição",
  goals: "Objetivos",
  name: "Nome",
  instagram: "Instagram",
  positioning: "Posicionamento",
  website: "Site",
  spotify: "Spotify",
  soundcloud: "SoundCloud",
  youtube: "YouTube",
  deadline: "Prazo",
  budget: "Investimento",
  current_moment: "Momento atual",
};
export const answerLabel = (key: string) =>
  questions.find((q) => q.id === key)?.title ?? labels[key] ?? key.replace(/_/g, " ");
export function answerText(value: unknown): string {
  if (Array.isArray(value)) return value.map(answerText).filter(Boolean).join(" · ");
  if (value && typeof value === "object")
    return Object.entries(value)
      .map(([k, v]) => `${answerLabel(k)}: ${answerText(v)}`)
      .join("\n");
  return value === null || value === undefined ? "" : String(value);
}
