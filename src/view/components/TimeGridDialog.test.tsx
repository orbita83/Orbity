import { hourColumnsFor } from "./TimeGridDialog";

describe("TimeGridDialog", () => {
  it("MOB-2: usa menos colunas de horas quando a largura não dá 48 dp por círculo", () => {
    // 6 colunas pedem 6 × 48 + 5 × 8 = 328 dp.
    expect(hourColumnsFor(400)).toBe(6);
    expect(hourColumnsFor(328)).toBe(6);
    // Telefone de 390 dp: sobram cerca de 252 dp para a grade.
    expect(hourColumnsFor(252)).toBe(4);
    expect(hourColumnsFor(170)).toBe(3);
  });
});
