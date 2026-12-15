import { render, waitFor } from "@testing-library/react-native";
import { OnboardingGate } from "@/view/components/OnboardingGate";

const mockState = { checking: true };
jest.mock("@/viewmodel/useOnboardingGateViewModel", () => ({
  useOnboardingGateViewModel: () => [mockState, {}],
}));

describe("OnboardingGate", () => {
  it("cobre a tela e não avisa a raiz enquanto verifica", async () => {
    mockState.checking = true;
    const onReady = jest.fn();
    const view = await render(<OnboardingGate onReady={onReady} />);

    expect(view.toJSON()).not.toBeNull();
    expect(onReady).not.toHaveBeenCalled();
  });

  it("avisa a raiz uma vez quando a verificação termina, para esconder a splash nativa", async () => {
    mockState.checking = false;
    const onReady = jest.fn();
    const view = await render(<OnboardingGate onReady={onReady} />);

    await waitFor(() => expect(onReady).toHaveBeenCalledTimes(1));
    expect(view.toJSON()).toBeNull();
  });
});
