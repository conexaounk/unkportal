import { describe, expect, it } from "vitest";
import { proposalTotal, sendBlocker } from "./proposal";

const ok = {
  title: "Proposta",
  services: [{ name: "X" }],
  portal_modules: ["branding"],
  duration_days: 90,
  total: 1000,
  activation_amount: 500,
};

describe("proposta", () => {
  it("total soma preço × quantidade", () =>
    expect(
      proposalTotal([
        { unit_price: 950, quantity: 3 },
        { unit_price: 300, quantity: 1 },
      ]),
    ).toBe(3150));
  it("proposta completa pode ser enviada", () => expect(sendBlocker(ok)).toBeNull());
  it("entrada maior que o total bloqueia", () =>
    expect(sendBlocker({ ...ok, activation_amount: 1500 })).toBe(
      "A entrada não pode passar do total.",
    ));
  it("sem módulos bloqueia", () =>
    expect(sendBlocker({ ...ok, portal_modules: [] })).toBe(
      "Libere ao menos um módulo do portal.",
    ));
  it("duração acima de 3660 dias bloqueia", () =>
    expect(sendBlocker({ ...ok, duration_days: 4000 })).toBe("Duração máxima de 3660 dias."));
});
