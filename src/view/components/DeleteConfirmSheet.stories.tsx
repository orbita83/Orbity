import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { fn } from "storybook/test";
import { ROUTINES_COPY, formatRoutinesCopy } from "../routinesCopy";
import { TASKS_COPY, formatTasksCopy } from "../tasksCopy";
import { themes } from "../theme/tokens";
import { DeleteConfirmSheet } from "./DeleteConfirmSheet";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };

const meta = {
  title: "Design System/Folha de exclusão",
  component: DeleteConfirmSheet,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <SafeAreaProvider initialMetrics={metrics}>
        <View style={styles.frame}>
          <Story />
        </View>
      </SafeAreaProvider>
    ),
  ],
  args: {
    visible: true,
    title: TASKS_COPY["delete.title.one"],
    message: TASKS_COPY["delete.message"],
    items: [{ key: "a", title: "Estudar para a prova de Cálculo" }],
    itemsLabel: TASKS_COPY["delete.items"],
    cancelLabel: TASKS_COPY["delete.cancel"],
    confirmLabel: TASKS_COPY["delete.confirm"],
    onCancel: fn(),
    onConfirm: fn(),
  },
} satisfies Meta<typeof DeleteConfirmSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const UmaTarefa: Story = { name: "Uma tarefa" };

export const VariasTarefas: Story = {
  name: "Várias tarefas (+ N)",
  args: {
    title: formatTasksCopy("delete.title.other", { n: 5 }),
    items: [
      { key: "a", title: "Estudar para a prova de Cálculo" },
      { key: "b", title: "Ler o capítulo 3 de Dom Casmurro" },
      { key: "c", title: "Revisar vocabulário de inglês" },
      { key: "d", title: "Lista de exercícios de Física" },
      { key: "e", title: "Praticar escalas no violão" },
    ],
    moreLabel: formatTasksCopy("delete.more.other", { n: 2 }),
  },
};

export const Rotinas: Story = {
  name: "Rotinas com tarefas",
  args: {
    title: formatRoutinesCopy("delete.title.many", { n: 2 }),
    message: formatRoutinesCopy("sheet.message.other", { n: 5 }),
    items: [
      { key: "mat", title: "Matemática", detail: "3 tarefas", icon: "calculate", hue: "sky" },
      { key: "ing", title: "Inglês", detail: "2 tarefas", icon: "translate", hue: "pink" },
    ],
    itemsLabel: ROUTINES_COPY["sheet.items"],
    cancelLabel: ROUTINES_COPY["sheet.cancel"],
    confirmLabel: ROUTINES_COPY["sheet.confirm"],
  },
};

const styles = StyleSheet.create({
  frame: { flex: 1, minHeight: metrics.frame.height, backgroundColor: themes.cosmic.color.surface },
});
