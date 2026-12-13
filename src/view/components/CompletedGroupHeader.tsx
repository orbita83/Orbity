import { Pressable, StyleSheet, Text, View } from "react-native";
import { themes } from "../theme/tokens";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;

export type CompletedGroupHeaderProps = {
  /** Texto visível (ex.: "Concluídas (3)"). */
  title: string;
  /** Nome no leitor de tela (ex.: "Concluídas, 3"). */
  accessibilityLabel: string;
  accessibilityHint: string;
  expanded: boolean;
  onToggle?: () => void;
};

/**
 * Cabeçalho do grupo "Concluídas (N)" no fim de "Todos", em Tarefas (#406) e Rotinas (#467): fechado por padrão,
 * abre e fecha a lista das concluídas. Nada é apagado; o filtro "Concluídas" continua mostrando todas.
 */
export const CompletedGroupHeader = ({ title, accessibilityLabel, accessibilityHint, expanded, onToggle }: CompletedGroupHeaderProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    accessibilityHint={accessibilityHint}
    accessibilityState={{ expanded }}
    onPress={onToggle}
    style={({ pressed }) => [styles.header, pressed && styles.pressed]}
  >
    <Text allowFontScaling style={styles.title}>
      {title}
    </Text>
    <View style={expanded ? undefined : styles.chevronClosed}>
      <MaterialSymbol name="expand_less" color={theme.color["on-surface-variant"]} size={theme.navbar.iconSize} />
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: theme.target.minSize,
    marginTop: theme.space.sm,
    paddingHorizontal: theme.primitive["space-4"],
    borderRadius: theme.radius.md,
  },
  title: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  chevronClosed: { transform: [{ rotate: "180deg" }] },
  pressed: { opacity: theme.motion.opacityPressed },
});
