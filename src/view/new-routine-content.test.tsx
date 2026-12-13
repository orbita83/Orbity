import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createDefaultCategories } from "@/model/entities/category";
import { NewRoutineScreenContent, type NewRoutineScreenContentProps } from "@/view/new-routine-content";
import { ROUTINES_COPY } from "@/view/routinesCopy";

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

const baseProps = (overrides: Partial<NewRoutineScreenContentProps> = {}): NewRoutineScreenContentProps => ({
  name: "",
  icon: "general",
  description: "",
  days: [],
  tasks: [],
  draft: "",
  nameError: false,
  daysError: false,
  formError: null,
  submitting: false,
  created: false,
  editing: false,
  loading: false,
  discardVisible: false,
  categories: createDefaultCategories(),
  descriptionOpen: false,
  setName: jest.fn(),
  setIcon: jest.fn(),
  setDescription: jest.fn(),
  toggleDay: jest.fn(),
  setDays: jest.fn(),
  setDraft: jest.fn(),
  addTask: jest.fn(),
  addSuggestedTask: jest.fn(),
  removeTask: jest.fn(),
  moveTaskUp: jest.fn(),
  submit: jest.fn(),
  reset: jest.fn(),
  requestLeave: jest.fn(() => true),
  cancelLeave: jest.fn(),
  openDescription: jest.fn(),
  onBack: jest.fn(),
  onFinish: jest.fn(),
  ...overrides,
});

describe("NewRoutineScreenContent", () => {
  it("exibe rótulo visível acima do campo de descrição quando descriptionOpen é verdadeiro", async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...baseProps({ descriptionOpen: true })} />
      </SafeAreaProvider>,
    );

    expect(screen.getByText(ROUTINES_COPY["form.description"])).toBeTruthy();
    expect(screen.getByLabelText(ROUTINES_COPY["form.description"])).toBeTruthy();
  });

  it("oculta o campo e o rótulo de descrição quando descriptionOpen é falso", async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...baseProps({ descriptionOpen: false })} />
      </SafeAreaProvider>,
    );

    expect(screen.queryByText(ROUTINES_COPY["form.description"])).toBeNull();
    expect(screen.getByRole("button", { name: ROUTINES_COPY["form.description.add"] })).toBeTruthy();
  });

  it("exibe 'Voltar sem criar' ao criar e chama onBack ao tocar no botão de voltar", async () => {
    const props = baseProps({ editing: false });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const backButton = screen.getByRole("button", { name: "Voltar sem criar" });
    expect(backButton).toBeTruthy();
    await fireEvent.press(backButton);
    expect(props.requestLeave).toHaveBeenCalledTimes(1);
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it("exibe 'Voltar sem salvar' ao editar e chama onBack ao tocar no botão de voltar", async () => {
    const props = baseProps({ editing: true });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewRoutineScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const backButton = screen.getByRole("button", { name: "Voltar sem salvar" });
    expect(backButton).toBeTruthy();
    await fireEvent.press(backButton);
    expect(props.requestLeave).toHaveBeenCalledTimes(1);
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });
});
