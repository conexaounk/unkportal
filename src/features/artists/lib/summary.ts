import { z } from "zod";

export const summaryInputSchema = z.object({
  intakeId: z.string().uuid(),
  answers: z
    .string()
    .trim()
    .min(20, "Forneça as respostas do artista.")
    .max(30000, "As respostas ultrapassam 30 mil caracteres."),
});
export function summaryDocument(document: Record<string, unknown>, summary: string) {
  return { ...document, summary: z.string().trim().min(1).max(12000).parse(summary) };
}
