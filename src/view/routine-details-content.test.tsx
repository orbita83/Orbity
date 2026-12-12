import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createDefaultCategories } from "@/model/entities/category";
import { RoutineDetailsScreenContent, type RoutineDetailsScreenContentProps } from "@/view/routine-details-content";
import { formatRoutinesCopy } from "@/view/routinesCopy";

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

const baseProps = (overrides: Partial<RoutineDetailsScreenContentProps> = {}): RoutineDetailsScreenContentProps => ({
  routine: {
    id: "r1",
    title: "Rotina da manhã",
    icon: "general",
    days: [1, 3, 5],
    tasks: [
      { id: "t1", title: "Revisar resumos", done: false },
      { id: "t2", title: "Resolver exercícios", done: false },
    ],
    activeToday: true,
    doneToday: false,
  },
  completedCount: 0,
  doneToday: false,
  confirmDeleteVisible: false,
  inactiveNotice: null,
  categories: createDefaultCategories(),
  loading: false,
  errorKey: null,
  toggleTask: jest.fn(),
  moveTaskUp: jest.fn(),
  completeAll: jest.fn(),
  undoAll: jest.fn(),
  dismissInactiveNotice: jest.fn(),
  requestDelete: jest.fn(),
  cancelDelete: jest.fn(),
  reload: jest.fn(async () => undefined),
  onBack: jest.fn(),
  onEdit: jest.fn(),
  onDeleted: jest.fn(),
  ...overrides,
});

describe("RoutineDetailsScreenContent", () => {
  it("expõe estado disabled acessível apenas no botão de subir do primeiro passo", async () => {
    const props = baseProps();
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <RoutineDetailsScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const firstUpButton = screen.getByRole("button", {
      name: formatRoutinesCopy("task.first", { name: "Revisar resumos" }),
    });
    const secondUpButton = screen.getByRole("button", {
      name: formatRoutinesCopy("task.moveUp", { name: "Resolver exercícios" }),
    });

    expect(firstUpButton.props.accessibilityState.disabled).toBe(true);
    expect(secondUpButton.props.accessibilityState.disabled).toBe(false);

    await fireEvent.press(secondUpButton);
    expect(props.moveTaskUp).toHaveBeenCalledWith(1);
  });
});
