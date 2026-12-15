import { render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { TimeGridDialog, hourColumnsFor } from "./TimeGridDialog";

describe("TimeGridDialog", () => {
  it("MOB-2: usa menos colunas de horas quando a largura não dá 48 dp por círculo", () => {
    // 6 colunas pedem 6 × 48 + 5 × 8 = 328 dp.
    expect(hourColumnsFor(400)).toBe(6);
    expect(hourColumnsFor(328)).toBe(6);
    // Telefone de 390 dp: sobram cerca de 252 dp para a grade.
    expect(hourColumnsFor(252)).toBe(4);
    expect(hourColumnsFor(170)).toBe(3);
  });

  it("#423: com reduce motion ativo, o diálogo usa animationType none", async () => {
    const spy = jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    try {
      await render(
        <TimeGridDialog
          visible
          title="Que horas começa?"
          mode="hour"
          options={[{ value: 8, label: "8", selected: false }]}
          onPick={jest.fn()}
          backLabel="Voltar"
          onBack={jest.fn()}
          closeLabel="Fechar"
          onClose={jest.fn()}
        />,
      );
      const tree = screen.toJSON() as { props?: { animationType?: string } };
      expect(tree.props?.animationType).toBe("none");
    } finally {
      spy.mockRestore();
    }
  });
});
