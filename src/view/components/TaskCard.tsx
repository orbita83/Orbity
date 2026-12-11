import { Animated, type GestureResponderEvent, Pressable, StyleSheet, Text, View } from "react-native";
import { cosmicBorders, cosmicColors, cosmicGradients, themes, type OrbityTheme } from "../theme/tokens";
import { useHoldFill } from "../useHoldFill";
import { CheckCircle } from "./CheckCircle";
import { CategoryTag } from "./CategoryTag";
import { GradientSurface } from "./GradientSurface";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";
import { SelectedCardSurface } from "./SelectedCardSurface";
import { SelectionMark } from "./SelectionMark";
import { StrikeText } from "./StrikeText";
import type { OptionsMenuAnchor } from "./OptionsMenu";

/** Categoria já pronta para exibir: o chamador converte o id em rótulo e ícone. */
export type TaskCardCategory = {
  label: string;
  symbol: MaterialSymbolName;
};

export type TaskCardProps = {
  title: string;
  dueDate?: string;
  /** Categoria de estudo, mostrada como tag antes do prazo (tag-categoria.md). */
  category?: TaskCardCategory;
  completed: boolean;
  onToggleCompleted: () => void;
  /** "•••": abre o menu de opções da tarefa (menu-opcoes.md), ancorado ao ponto tocado. */
  onOptionsPress?: (anchor: OptionsMenuAnchor | null) => void;
  /** Toque simples no card: abre o detalhe da tarefa (protótipo 2.4). */
  onPress?: () => void;
  /** Toque longo no card: abre a seleção múltipla (padrão F6). */
  onLongPress?: () => void;
  /** Tarefa fixada no topo da lista. */
  pinned?: boolean;
  /** Modo de seleção múltipla: o card inteiro alterna a seleção. */
  selectionMode?: boolean;
  selected?: boolean;
  /** Muda a cada mudança na seleção; a marca preenchida pula quando ele muda (ODS 1.4). */
  selectionKey?: string;
  onToggleSelected?: () => void;
  theme?: OrbityTheme;
};

export const TaskCard = ({
  title,
  dueDate,
  category,
  completed,
  onToggleCompleted,
  onOptionsPress,
  onPress,
  onLongPress,
  pinned = false,
  selectionMode = false,
  selected = false,
  selectionKey = "",
  onToggleSelected,
  theme = themes.cosmic,
}: TaskCardProps) => {
  const styles = createStyles(theme, completed);
  const cosmic = Boolean(theme.componentOverrides?.cardSurface);
  const hold = useHoldFill();

  // Com toque longo, o conteúdo vira um único elemento acessível e o VoiceOver
  // ignora o rótulo próprio da tag; por isso o rótulo do grupo repete "Categoria: …".
  const contentLabel = [title, category ? `Categoria: ${category.label}` : null, dueDate ?? null]
    .filter(Boolean)
    .join(", ");
  const content = (
    <View style={styles.content}>
      <StrikeText text={title} struck={completed} style={styles.title} theme={theme} />
      {category || dueDate ? (
        <View style={styles.meta}>
          {category ? <CategoryTag label={category.label} symbol={category.symbol} theme={theme} /> : null}
          {dueDate ? (
            <Text allowFontScaling style={styles.dueDate}>
              {dueDate}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  if (selectionMode) {
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`Selecionar tarefa: ${title}`}
        accessibilityState={{ checked: selected }}
        aria-checked={selected}
        onPress={onToggleSelected}
        style={({ pressed }) => [styles.card, selected && styles.cardSelected, pressed && styles.pressed]}
      >
        {/* ODS 1.4: o selecionado ganha o fundo tingido, a borda de 2 dp em color.action e a marca de 28 dp. */}
        {cosmic ? <SelectedCardSurface selected={selected} /> : null}
        <SelectionMark selected={selected} popKey={selectionKey} />
        {content}
        {pinned ? (
          <View accessible accessibilityRole="image" accessibilityLabel="Fixada" style={styles.pin}>
            <MaterialSymbol name="push_pin" filled color={theme.color["on-surface-variant"]} size={theme.space.md} />
          </View>
        ) : null}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, hold.holding && styles.cardHolding]} onLayout={hold.onLayout}>
      {cosmic ? <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} /> : null}
      {hold.ready ? (
        <Animated.View pointerEvents="none" style={[styles.holdFill, { transform: [{ translateX: hold.translateX }] }]}>
          {cosmic ? <GradientSurface from={cosmicGradients.hold[0]} to={cosmicGradients.hold[1]} horizontal translucent /> : null}
        </Animated.View>
      ) : null}
      <CheckCircle
        checked={completed}
        onToggle={onToggleCompleted}
        accessibilityLabel={`${completed ? "Desmarcar" : "Concluir"} tarefa: ${title}`}
      />
      <Pressable
        accessible={Boolean(onPress || onLongPress)}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={onPress || onLongPress ? contentLabel : undefined}
        accessibilityHint={
          onPress
            ? "Abre a tarefa. Toque longo para selecionar várias tarefas"
            : onLongPress
              ? "Toque longo para selecionar várias tarefas"
              : undefined
        }
        onPress={onPress}
        onLongPress={
          onLongPress
            ? () => {
                // A seleção troca o card de forma antes de o dedo soltar: o preenchimento zera aqui.
                hold.reset();
                onLongPress();
              }
            : undefined
        }
        onPressIn={onLongPress ? hold.start : undefined}
        onPressOut={onLongPress ? hold.end : undefined}
        delayLongPress={theme.motion.durationHold}
        disabled={!onPress && !onLongPress}
        style={styles.contentPressable}
      >
        {content}
      </Pressable>
      {/* ODS 1.3: o alfinete fica no fim do card, antes do "•••", sem empurrar o título. */}
      {pinned ? (
        <View accessible accessibilityRole="image" accessibilityLabel="Fixada" style={styles.pin}>
          <MaterialSymbol name="push_pin" filled color={theme.color["on-surface-variant"]} size={theme.space.md} />
        </View>
      ) : null}
      {onOptionsPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Opções da tarefa: ${title}`}
          accessibilityHint="Abre o menu com Editar, Fixar e Excluir"
          onPress={(event?: GestureResponderEvent) => onOptionsPress(anchorOf(event, theme.target.minSize))}
          style={({ pressed }) => [styles.optionsButton, pressed && styles.pressed]}
        >
          <MaterialSymbol name="more_horiz" color={cosmicColors.inactive} size={theme.navbar.iconSize} />
        </Pressable>
      ) : null}
    </View>
  );
};

/** Área do "•••" na janela, a partir do ponto tocado (o alvo tem 48 dp). */
const anchorOf = (event: GestureResponderEvent | undefined, target: number): OptionsMenuAnchor | null => {
  const native = event?.nativeEvent;
  if (!native || typeof native.pageX !== "number") return null;
  return { x: native.pageX - target / 2, y: native.pageY - target / 2, width: target, height: target };
};

const createStyles = (theme: OrbityTheme, completed: boolean) =>
  StyleSheet.create({
    card: {
      alignItems: "center",
      backgroundColor: theme.componentOverrides?.cardSurface ?? theme.color.surface,
      borderColor: theme.componentOverrides?.cardSurface ? cosmicBorders.card : theme.color["border-subtle"],
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.widthThin,
      flexDirection: "row",
      gap: theme.primitive["space-4"],
      overflow: "hidden",
      paddingHorizontal: theme.primitive["space-4"],
      paddingVertical: theme.space.sm,
    },
    cardSelected: {
      borderColor: theme.color.action,
      borderWidth: theme.focus.ringWidth,
    },
    cardHolding: { borderColor: theme.color.action },
    holdFill: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      // ODS 1.4: no cósmico, o preenchimento é o gradiente cosmicGradients.hold desenhado por dentro.
      backgroundColor: theme.componentOverrides?.cardSurface ? undefined : theme.color["action-subtle"],
    },
    pressed: { opacity: theme.motion.opacityPressed },
    contentPressable: { flex: 1, minWidth: 0 },
    content: { flex: 1, gap: theme.primitive["space-4"], minWidth: 0, paddingVertical: theme.primitive["space-4"] },
    // Tag e prazo na mesma linha; com texto ampliado, quebram em vez de truncar (tag-categoria.md).
    meta: {
      alignItems: "center",
      columnGap: theme.space.sm,
      flexDirection: "row",
      flexWrap: "wrap",
      rowGap: theme.primitive["space-4"],
    },
    // Concluída: título em on-surface-variant e risco de 2 dp desenhado pelo StrikeText (#404).
    title: {
      ...theme.font.body,
      color: completed ? theme.color["on-surface-variant"] : theme.color["on-surface"],
      flexShrink: 1,
    },
    dueDate: { ...theme.font.label, color: theme.color["on-surface-variant"] },
    pin: { justifyContent: "center", minHeight: theme.target.minSize },
    optionsButton: {
      alignItems: "center",
      justifyContent: "center",
      minHeight: theme.target.minSize,
      minWidth: theme.target.minSize,
      borderRadius: theme.radius.md,
    },
  });
