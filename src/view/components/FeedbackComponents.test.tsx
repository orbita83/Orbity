import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo, StyleSheet } from "react-native";
import { ConfirmDialog } from "@/view/components/ConfirmDialog";
import { ContextualActionBar, ContextualHeader } from "@/view/components/ContextualActionBar";
import { Snackbar } from "@/view/components/Snackbar";
import { SuccessDialog } from "@/view/components/SuccessDialog";
import { ROUTINES_COPY, formatRoutinesCopy } from "@/view/routinesCopy";
import { TASKS_COPY, formatTasksCopy } from "@/view/tasksCopy";
import { themes } from "@/view/theme/tokens";

type JsonNode = { type?: string; props?: Record<string, unknown>; children?: JsonNode[] | null };

const hasNodeType = (node: JsonNode | null | undefined, types: readonly string[]): boolean => {
  if (!node || typeof node !== "object") return false;
  if (node.type && types.includes(node.type)) return true;
  return Array.isArray(node.children) && node.children.some((child) => hasNodeType(child, types));
};

const createTouchEvent = () => ({
  persist: jest.fn(),
  currentTarget: 1,
  nativeEvent: { pageX: 0, pageY: 0, locationX: 0, locationY: 0, timestamp: 0, touches: [] },
});

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

beforeEach(() => {
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
});

afterEach(() => jest.restoreAllMocks());

const dialogProps = {
  visible: true,
  title: "Excluir a rotina Matemática?",
  message: "Ela sai da sua lista e não aparece mais nos próximos dias.",
  icon: "delete_outline" as const,
  cancelLabel: "Manter rotina",
  confirmLabel: "Excluir rotina",
};

describe("ConfirmDialog", () => {
  it("a ação secundária e o ✕ cancelam; só a ação primária confirma", async () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    await render(<ConfirmDialog {...dialogProps} onCancel={onCancel} onConfirm={onConfirm} />);

    expect(screen.getByRole("header", { name: dialogProps.title })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Manter rotina" }));
    await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: "Excluir rotina" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it.each([
    {
      scenario: "exclusão individual de tarefa",
      title: TASKS_COPY["delete.title.one"],
      message: TASKS_COPY["delete.message"],
      cancelLabel: TASKS_COPY["delete.cancel"],
      confirmLabel: TASKS_COPY["delete.confirm"],
    },
    {
      scenario: "exclusão múltipla de tarefas",
      title: formatTasksCopy("delete.title.other", { n: 2 }),
      message: TASKS_COPY["delete.message"],
      cancelLabel: TASKS_COPY["delete.cancel"],
      confirmLabel: TASKS_COPY["delete.confirm"],
    },
    {
      scenario: "exclusão de rotina",
      title: formatRoutinesCopy("delete.title", { name: "Matemática" }),
      message: formatRoutinesCopy("delete.message.other", { n: 3 }),
      cancelLabel: ROUTINES_COPY["delete.cancel"],
      confirmLabel: ROUTINES_COPY["delete.confirm"],
    },
  ])("aplica estilo primário na confirmação e secundário no cancelamento ($scenario)", async ({
    title,
    message,
    cancelLabel,
    confirmLabel,
  }) => {
    await render(
      <ConfirmDialog
        visible
        icon="delete_outline"
        title={title}
        message={message}
        cancelLabel={cancelLabel}
        confirmLabel={confirmLabel}
        onCancel={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );

    const confirmButton = screen.getByRole("button", { name: confirmLabel });
    const cancelButton = screen.getByRole("button", { name: cancelLabel });
    const confirmStyle = StyleSheet.flatten(confirmButton.props.style);
    const cancelStyle = StyleSheet.flatten(cancelButton.props.style);

    expect(confirmStyle.backgroundColor).toBe(themes.cosmic.button.bg);
    expect(cancelStyle.backgroundColor).toBeUndefined();
    expect(cancelStyle.borderColor).toBe(themes.cosmic.color["border-control"]);
    expect(cancelStyle.borderWidth).toBe(themes.cosmic.border.widthThin);

    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.props.accessibilityLabel)).toEqual(["Fechar", confirmLabel, cancelLabel]);
  });

  it("fechado, não mostra nada", async () => {
    await render(<ConfirmDialog {...dialogProps} visible={false} onCancel={jest.fn()} onConfirm={jest.fn()} />);
    expect(screen.queryByText(dialogProps.title)).toBeNull();
  });

  it("suporta orientação retrato e paisagem com rolagem interna", async () => {
    await render(<ConfirmDialog {...dialogProps} onCancel={jest.fn()} onConfirm={jest.fn()} />);
    const tree = screen.toJSON() as JsonNode;
    expect(tree.props?.supportedOrientations).toEqual(["portrait", "landscape"]);
    expect(hasNodeType(tree, ["RCTScrollView", "ScrollView"])).toBe(true);
  });

  it("aplica border-control no botão secundário opcional e aciona onSecondaryAction (issue #326)", async () => {
    const onSecondaryAction = jest.fn();
    await render(
      <SuccessDialog
        visible
        title="Tarefa criada!"
        message="Ela já está na sua lista."
        actionLabel="Ver minhas tarefas"
        onClose={jest.fn()}
        secondaryActionLabel="Agora não"
        onSecondaryAction={onSecondaryAction}
      />,
    );

    const secondaryButton = screen.getByRole("button", { name: "Agora não" });
    const secondaryStyle = StyleSheet.flatten(secondaryButton.props.style);
    expect(secondaryStyle.borderColor).toBe(themes.cosmic.color["border-control"]);
    expect(secondaryStyle.borderWidth).toBe(themes.cosmic.border.widthThin);

    await fireEvent.press(secondaryButton);
    expect(onSecondaryAction).toHaveBeenCalledTimes(1);
  });
});

describe("SuccessDialog", () => {
  it("#461: com onAction, a ação principal não fecha pelo onClose; sem ela, as duas saídas fecham", async () => {
    const onClose = jest.fn();
    const onAction = jest.fn();
    const props = { visible: true, title: "Rotina atualizada!", message: "As alterações foram salvas.", actionLabel: "Ver rotina", onClose };
    const view = await render(<SuccessDialog {...props} onAction={onAction} />);

    await fireEvent.press(screen.getByRole("button", { name: "Ver rotina" }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await view.rerender(<SuccessDialog {...props} />);
    await fireEvent.press(screen.getByRole("button", { name: "Ver rotina" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("suporta orientação retrato e paisagem com rolagem interna", async () => {
    await render(
      <SuccessDialog
        visible
        title="Tarefa criada!"
        message="Ela já está na sua lista."
        actionLabel="Ver minhas tarefas"
        onClose={jest.fn()}
      />,
    );
    const tree = screen.toJSON() as JsonNode;
    expect(tree.props?.supportedOrientations).toEqual(["portrait", "landscape"]);
    expect(hasNodeType(tree, ["RCTScrollView", "ScrollView"])).toBe(true);
  });

  it("aplica border-control no botão secundário opcional e aciona onSecondaryAction (issue #326)", async () => {
    const onSecondaryAction = jest.fn();
    await render(
      <SuccessDialog
        visible
        title="Tarefa criada!"
        message="Ela já está na sua lista."
        actionLabel="Ver minhas tarefas"
        onClose={jest.fn()}
        secondaryActionLabel="Agora não"
        onSecondaryAction={onSecondaryAction}
      />,
    );

    const secondaryButton = screen.getByRole("button", { name: "Agora não" });
    const secondaryStyle = StyleSheet.flatten(secondaryButton.props.style);
    expect(secondaryStyle.borderColor).toBe(themes.cosmic.color["border-control"]);
    expect(secondaryStyle.borderWidth).toBe(themes.cosmic.border.widthThin);

    await fireEvent.press(secondaryButton);
    expect(onSecondaryAction).toHaveBeenCalledTimes(1);
  });

  it("respeita reduceMotion no animationType e na escala ao pressionar (issue #327)", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);

    await render(
      <SuccessDialog
        visible
        title="Tarefa criada!"
        message="Ela já está na sua lista."
        actionLabel="Ver minhas tarefas"
        onClose={jest.fn()}
        secondaryActionLabel="Agora não"
        onSecondaryAction={jest.fn()}
      />,
    );

    await waitFor(() => {
      const tree = screen.toJSON() as JsonNode;
      expect(tree.props?.animationType).toBe("none");
    });

    const closeButton = screen.getByRole("button", { name: "Fechar" });
    await fireEvent(closeButton, "responderGrant", createTouchEvent());
    const closeStyle = StyleSheet.flatten(closeButton.props.style);
    expect(closeStyle.opacity).toBe(themes.cosmic.motion.opacityPressed);
    expect(closeStyle.transform).toBeUndefined();

    const secondaryButton = screen.getByRole("button", { name: "Agora não" });
    await fireEvent(secondaryButton, "responderGrant", createTouchEvent());
    const secondaryStyle = StyleSheet.flatten(secondaryButton.props.style);
    expect(secondaryStyle.opacity).toBe(themes.cosmic.motion.opacityPressed);
    expect(secondaryStyle.transform).toBeUndefined();
  });
});

describe("Snackbar", () => {
  it("mostra a mensagem e dispara a ação", async () => {
    const onAction = jest.fn();
    await render(<Snackbar message="Rotina Matemática excluída." actionLabel="Desfazer" onAction={onAction} />);

    expect(screen.getByText("Rotina Matemática excluída.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Desfazer" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});

describe("Barra de ações contextuais", () => {
  it("o ✕ sai da seleção, o número aparece com a palavra e o botão de texto alterna", async () => {
    const onCancel = jest.fn();
    const onToggleAll = jest.fn();
    await render(
      <ContextualHeader
        count={2}
        countWord="selecionadas"
        toggleAllLabel="Selecionar todas"
        onToggleAll={onToggleAll}
        onCancel={onCancel}
        popKey="a,b"
      />,
    );

    expect(screen.getByText("2")).toBeTruthy();
    expect(screen.getByText("selecionadas")).toBeTruthy();
    expect(screen.getByLabelText("2 selecionadas")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Selecionar todas" }));
    expect(onToggleAll).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Sair da seleção" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("cada ação tem rótulo, o Excluir mostra o selo, e a desabilitada não dispara", async () => {
    const pin = jest.fn();
    const remove = jest.fn();
    const { rerender } = await render(
      <ContextualActionBar
        accessibilityLabel="Ações das tarefas selecionadas"
        actions={[
          { id: "pin", label: "Fixar", icon: "push_pin", onPress: pin, variant: "tonal" },
          { id: "delete", label: "Excluir", accessibilityLabel: "Excluir 3 tarefas", icon: "delete_outline", onPress: remove, variant: "destructive", badge: 3 },
        ]}
      />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Fixar" }));
    expect(pin).toHaveBeenCalledTimes(1);
    expect(screen.getByText("3")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Excluir 3 tarefas" }));
    expect(remove).toHaveBeenCalledTimes(1);

    await rerender(
      <ContextualActionBar
        accessibilityLabel="Ações das tarefas selecionadas"
        actions={[{ id: "delete", label: "Excluir", icon: "delete_outline", onPress: remove, variant: "destructive", disabled: true }]}
      />,
    );
    const del = screen.getByRole("button", { name: "Excluir" });
    expect(del.props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(del);
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
