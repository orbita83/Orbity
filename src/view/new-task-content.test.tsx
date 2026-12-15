import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createDefaultCategories } from "@/model/entities/category";
import { NewTaskScreenContent, type NewTaskScreenContentProps } from "@/view/new-task-content";
import { TASKS_COPY } from "@/view/tasksCopy";

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
};

const baseProps = (overrides: Partial<NewTaskScreenContentProps> = {}): NewTaskScreenContentProps => ({
  fields: {
    title: "",
    description: "",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    category: undefined,
  },
  titleError: false,
  rejectedSubmits: 0,
  formError: null,
  reminderPermissionNotice: null,
  exactReminderPrompt: false,
  activePicker: null,
  dateOptions: [],
  timeOptions: [],
  categoryOptions: [],
  categories: createDefaultCategories(),
  submitting: false,
  created: false,
  editing: false,
  dayStrip: [],
  selectedDay: null,
  startMinutes: null,
  endMinutes: null,
  durationMinutes: null,
  otherDayEnd: null,
  endMovedToSameDay: false,
  timePicker: null,
  descriptionOpen: false,
  setField: jest.fn(),
  selectCategory: jest.fn(),
  openPicker: jest.fn(),
  closePicker: jest.fn(),
  submit: jest.fn(),
  reset: jest.fn(),
  selectDay: jest.fn(),
  setStartMinutes: jest.fn(),
  shiftStart: jest.fn(),
  setDurationMinutes: jest.fn(),
  setEndMinutes: jest.fn(),
  clearTime: jest.fn(),
  openTimePicker: jest.fn(),
  pickHour: jest.fn(),
  pickQuarter: jest.fn(),
  backToHours: jest.fn(),
  closeTimePicker: jest.fn(),
  openDescription: jest.fn(),
  onClose: jest.fn(),
  onFinish: jest.fn(),
  ...overrides,
});

describe("NewTaskScreenContent", () => {
  it("exibe rótulo visível acima do campo de descrição quando descriptionOpen é verdadeiro", async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewTaskScreenContent {...baseProps({ descriptionOpen: true })} />
      </SafeAreaProvider>,
    );

    expect(screen.getByText(TASKS_COPY["form.description"])).toBeTruthy();
    expect(screen.getByLabelText(TASKS_COPY["form.description"])).toBeTruthy();
  });

  it("oculta o campo e o rótulo de descrição quando descriptionOpen é falso", async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewTaskScreenContent {...baseProps({ descriptionOpen: false })} />
      </SafeAreaProvider>,
    );

    expect(screen.queryByText(TASKS_COPY["form.description"])).toBeNull();
    expect(screen.getByRole("button", { name: TASKS_COPY["form.description.add"] })).toBeTruthy();
  });

  it("exibe 'Voltar sem criar' ao criar e chama onClose ao tocar no botão de voltar", async () => {
    const props = baseProps({ editing: false });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewTaskScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const backButton = screen.getByRole("button", { name: "Voltar sem criar" });
    expect(backButton).toBeTruthy();
    await fireEvent.press(backButton);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("exibe 'Voltar sem salvar' ao editar e chama onClose ao tocar no botão de voltar", async () => {
    const props = baseProps({ editing: true });
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewTaskScreenContent {...props} />
      </SafeAreaProvider>,
    );

    const backButton = screen.getByRole("button", { name: "Voltar sem salvar" });
    expect(backButton).toBeTruthy();
    await fireEvent.press(backButton);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("#418: container de períodos usa flexWrap wrap para não esmagar texto ampliado", async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <NewTaskScreenContent
          {...baseProps({
            selectedDay: { value: "03/12/2026", offset: 0, weekday: 4, day: 3, month: 12 },
            startMinutes: null,
          })}
        />
      </SafeAreaProvider>,
    );

    const morningButton = screen.getByRole("button", { name: /Manhã/ });
    const periodsContainer = morningButton.parent;
    expect(StyleSheet.flatten(periodsContainer?.props.style).flexWrap).toBe("wrap");
  });
});
