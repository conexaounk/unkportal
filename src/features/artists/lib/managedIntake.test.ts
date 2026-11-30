import { describe, expect, it } from "vitest";
import { managedIntakeSchema } from "./managedIntake";
import { questions } from "./model";

const base = { artistName: "Artista Teste", genre: "House", answers: {}, finish: false };
describe("cadastro fornecido pelo gestor", () => {
  it("permite preparar o espaço com respostas parciais", () => {
    expect(
      managedIntakeSchema.safeParse({
        ...base,
        answers: { career_story: "História do artista fornecida pelo gestor" },
      }).success,
    ).toBe(true);
  });
  it("não conclui questionário sem respostas obrigatórias", () => {
    expect(managedIntakeSchema.safeParse({ ...base, finish: true }).success).toBe(false);
  });
  it("conclui com todas as respostas oficiais", () => {
    const answers = Object.fromEntries(
      questions
        .filter((q) => !q.optional)
        .map((q) => [
          q.id,
          q.type === "multi"
            ? [q.options?.[0]]
            : (q.options?.[0] ?? "Resposta fornecida pelo gestor"),
        ]),
    );
    expect(managedIntakeSchema.safeParse({ ...base, answers, finish: true }).success).toBe(true);
  });
  it("rejeita opções inexistentes", () => {
    expect(
      managedIntakeSchema.safeParse({ ...base, answers: { career_stage: "inventado" } }).success,
    ).toBe(false);
  });
  it("rejeita mais de três características em not_me", () => {
    expect(
      managedIntakeSchema.safeParse({
        ...base,
        answers: {
          not_me: [
            "Distância ou frieza",
            "Excesso ou exagero",
            "Agressividade",
            "Uma imagem genérica",
          ],
        },
      }).success,
    ).toBe(false);
  });
});
