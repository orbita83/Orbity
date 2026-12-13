import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { MaterialSymbol } from "./MaterialSymbol";
import { PrimaryButton } from "./PrimaryButton";

const theme = themes.cosmic;
const DIALOG_MAX_WIDTH = theme.size.dialogIcon * 5;

export type SuccessDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  actionLabel: string;
  /** Chamado pelo ✕ e pelo voltar do sistema; também pela ação principal, quando não há `onAction`. */
  onClose: () => void;
  /** Ação principal, quando ela faz algo além de fechar (ex.: "Ver rotina", #461). */
  onAction?: () => void;
  /**
   * Ação secundária opcional, abaixo da principal e com o estilo secundário do Modal (ex.: "Permitir alarmes e
   * lembretes", #293). Aparece só quando `secondaryActionLabel` e `onSecondaryAction` são informados.
   */
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  /**
   * Ilustração decorativa no lugar do ✓ (ex.: o quadro de 96 dp da categoria em "Tarefa criada!", ODS 1.4).
   * Fica oculta do leitor de tela; o título e a mensagem dizem o que aconteceu.
   */
  illustration?: ReactNode;
};

/** Variante de sucesso do Modal do ODS (ex.: "Tarefa criada!", protótipo 2.2). */
export const SuccessDialog = ({
  visible,
  title,
  message,
  actionLabel,
  onClose,
  onAction = onClose,
  secondaryActionLabel,
  onSecondaryAction,
  illustration,
}: SuccessDialogProps) => {
  const reduceMotion = useReduceMotion();

  return (
  <Modal
    visible={visible}
    transparent
    animationType={reduceMotion ? "none" : "fade"}
    supportedOrientations={["portrait", "landscape"]}
    onRequestClose={onClose}
    statusBarTranslucent
  >
    <View style={styles.scrim}>
      <ScrollView
        style={styles.scrimScroll}
        contentContainerStyle={styles.scrimContent}
        bounces={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View accessibilityViewIsModal aria-modal style={styles.surface}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar"
          onPress={onClose}
          style={({ pressed }) => [styles.close, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
        >
          <MaterialSymbol name="close" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
        </Pressable>
        {illustration ? (
          <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.illustration}>
            {illustration}
          </View>
        ) : (
          <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.icon}>
            <MaterialSymbol name="check" color={theme.color.success} size={theme.size.dialogIcon / 2} />
          </View>
        )}
        <View style={styles.texts}>
          <Text accessibilityRole="header" allowFontScaling style={styles.title}>
            {title}
          </Text>
          <Text allowFontScaling style={styles.message}>
            {message}
          </Text>
        </View>
        <View style={styles.actions}>
          <PrimaryButton theme={theme} label={actionLabel} onPress={onAction} />
          {secondaryActionLabel && onSecondaryAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={secondaryActionLabel}
              onPress={onSecondaryAction}
              style={({ pressed }) => [styles.secondary, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
            >
              <Text allowFontScaling style={styles.secondaryLabel}>
                {secondaryActionLabel}
              </Text>
            </Pressable>
          ) : null}
        </View>
        </View>
      </ScrollView>
    </View>
  </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: theme.color.scrim },
  scrimScroll: { flex: 1 },
  scrimContent: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: theme.space.lg },
  surface: {
    width: "100%",
    maxWidth: DIALOG_MAX_WIDTH,
    gap: theme.space.md,
    padding: theme.space.lg,
    paddingTop: theme.space.sm,
    borderRadius: theme.sheet.radius,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
    boxShadow: theme.shadow.modal,
  },
  close: {
    alignSelf: "flex-end",
    width: theme.target.minSize,
    height: theme.target.minSize,
    marginRight: -theme.space.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  icon: {
    alignSelf: "center",
    width: theme.size.dialogIcon,
    height: theme.size.dialogIcon,
    borderRadius: theme.size.dialogIcon / 2,
    borderWidth: theme.focus.ringWidth,
    borderColor: theme.color.success,
    backgroundColor: theme.color["action-subtle"],
    alignItems: "center",
    justifyContent: "center",
  },
  illustration: { alignSelf: "center" },
  texts: { gap: theme.primitive["space-4"] },
  title: { ...theme.font.title, color: theme.color["on-surface"], textAlign: "center" },
  message: { ...theme.font.body, color: theme.color["on-surface-variant"], textAlign: "center" },
  actions: { gap: theme.space.sm },
  secondary: {
    minHeight: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
  },
  secondaryLabel: { ...theme.font.label, color: theme.color["on-surface"], textAlign: "center" },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
});
