import { describe, expect, it } from "vitest";
import { journeyStage } from "./journey";

describe("journeyStage", () => {
  it("contrato ativo = portal ativo", () =>
    expect(
      journeyStage({
        intakeStatus: "completed",
        proposalStatus: "Aceita",
        contractStatus: "active",
      }),
    ).toBe(5));
  it("contrato suspenso = pagamento conferido", () =>
    expect(
      journeyStage({
        intakeStatus: "completed",
        proposalStatus: "Aceita",
        contractStatus: "suspended",
      }),
    ).toBe(4));
  it("proposta aceita", () =>
    expect(
      journeyStage({ intakeStatus: "completed", proposalStatus: "Aceita", contractStatus: null }),
    ).toBe(3));
  it("proposta enviada", () =>
    expect(
      journeyStage({ intakeStatus: "completed", proposalStatus: "Enviada", contractStatus: null }),
    ).toBe(2));
  it("respostas recebidas", () =>
    expect(
      journeyStage({ intakeStatus: "completed", proposalStatus: "Rascunho", contractStatus: null }),
    ).toBe(1));
  it("pré-cadastro", () =>
    expect(
      journeyStage({ intakeStatus: "in_progress", proposalStatus: null, contractStatus: null }),
    ).toBe(0));
  it("ajustes solicitados conta como proposta enviada", () =>
    expect(
      journeyStage({
        intakeStatus: "completed",
        proposalStatus: "Ajustes solicitados",
        contractStatus: null,
      }),
    ).toBe(2));
});
