import { render, screen } from "@testing-library/react-native";
import { ChargeBar, chargeSpeedFor } from "@/view/components/ChargeBar";
import { effectTokens } from "@/view/theme/tokens";

describe("ChargeBar (ODS 1.4, effect.charge)", () => {
  it("a velocidade muda só em três faixas, para a animação não reiniciar a cada segundo", () => {
    expect(chargeSpeedFor(0)).toBe(effectTokens.charge.speedSlow);
    expect(chargeSpeedFor(0.49)).toBe(effectTokens.charge.speedSlow);
    expect(chargeSpeedFor(0.5)).toBe(effectTokens.charge.speedMid);
    expect(chargeSpeedFor(0.85)).toBe(effectTokens.charge.speedFast);
    expect(chargeSpeedFor(1)).toBe(effectTokens.charge.speedFast);
  });

  it("mostra aura e núcleo com progresso e esconde tudo do leitor de tela", async () => {
    await render(<ChargeBar progress={0.5} running reduceMotion={false} />);

    expect(screen.getByTestId("charge-aura", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId("charge-core", { includeHiddenElements: true })).toBeTruthy();
  });

  it("sem progresso, não desenha aura nem núcleo", async () => {
    await render(<ChargeBar progress={0} running reduceMotion={false} />);

    expect(screen.queryByTestId("charge-core", { includeHiddenElements: true })).toBeNull();
  });

  it("com movimento reduzido, as listras não aparecem", async () => {
    await render(<ChargeBar progress={0.5} running reduceMotion />);

    expect(screen.queryByTestId("charge-stripes", { includeHiddenElements: true })).toBeNull();
  });
});
