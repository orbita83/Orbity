import { useEffect, useState } from "react";
import { Animated, Easing, type LayoutChangeEvent, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CATEGORY_TINT_OPACITY, cosmicBorders, cosmicColors, cosmicGradients, themes, type CategoryHue } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { GradientSurface } from "./GradientSurface";
import { IconTile } from "./IconTile";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";

const theme = themes.cosmic;
const motion = theme.motion;
/** Quadro da lixeira no cabeçalho: 56 dp (alvo mínimo + `space.sm`), como no protótipo 0.4. */
const HEADER_TILE = theme.target.minSize + theme.space.sm;
const HEADER_ICON = theme.space.lg + theme.space.sm / 2;
/** Aro do item de tarefa: 20 dp, o tamanho do círculo de concluir em listas compactas. */
const TASK_RING = theme.space.md + theme.space.sm / 2;
const ITEM_GAP = theme.space.sm + theme.space.sm / 2;
const MAX_ITEMS = 3;
const STANDARD = Easing.bezier(...motion.easingStandard);
const ITEM_EASING = Easing.bezier(...motion.sheetItemEasing);

export type DeleteConfirmSheetItem = {
  key: string;
  title: string;
  /** Linha de apoio (ex.: "5 tarefas" na rotina). */
  detail?: string;
  /** Com ícone, o item mostra o quadro de ícone (rotinas); sem ícone, o aro da tarefa. */
  icon?: MaterialSymbolName;
  hue?: CategoryHue;
};

export type DeleteConfirmSheetProps = {
  visible: boolean;
  /** "Excluir tarefa?" ou "Excluir N tarefas?" (`font.title`). */
  title: string;
  /** Subtítulo curto (ex.: "Dá para desfazer logo depois."). */
  message: string;
  /** Itens que serão excluídos; a folha mostra até 3. */
  items: readonly DeleteConfirmSheetItem[];
  /** Linha "+ N tarefas" quando há mais de 3 itens. */
  moreLabel?: string;
  /** Nome acessível da lista de itens. */
  itemsLabel: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
};

type SheetItemProps = { item: DeleteConfirmSheetItem; index: number; reduceMotion: boolean; play: boolean };

/** Item que entra em cascata (`motion.sheet.item`, atraso de `motion.stagger`). */
const SheetItem = ({ item, index, reduceMotion, play }: SheetItemProps) => {
  const [progress] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    if (!play) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.sheetItemEnter,
      delay: index * motion.stagger,
      easing: ITEM_EASING,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [index, play, progress, reduceMotion]);

  const animated = {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: "clamp" }),
    transform: [
      { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [motion.staggerRise, 0] }) },
      { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [motion.sheetItemScale, 1] }) },
    ],
  };

  return (
    <Animated.View style={[styles.item, item.icon ? styles.itemWithTile : null, animated]}>
      {item.icon ? <IconTile icon={item.icon} hue={item.hue} size="sm" /> : <View style={styles.ring} />}
      <View style={styles.itemText}>
        {/* Título inteiro: numa exclusão, a parte que diferencia os itens não pode ficar escondida. */}
        <Text allowFontScaling style={styles.itemTitle}>
          {item.title}
        </Text>
        {item.detail ? (
          <Text allowFontScaling style={styles.itemDetail}>
            {item.detail}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
};

/**
 * Variante Confirmação em folha do Modal do ODS (modal.md, 1.4): sobe do rodapé, mostra o que vai ser
 * excluído e oferece Cancelar e Excluir lado a lado. Sem "✕": cancela pelo botão, pelo véu ou pelo voltar.
 */
export const DeleteConfirmSheet = ({ visible, onCancel, ...props }: DeleteConfirmSheetProps) => (
  <Modal
    visible={visible}
    transparent
    animationType="none"
    supportedOrientations={["portrait", "landscape"]}
    onRequestClose={onCancel}
    statusBarTranslucent
  >
    {/* Montado só enquanto aberta: cada abertura começa do zero e refaz a subida e a cascata. */}
    {visible ? <SheetBody onCancel={onCancel} {...props} /> : null}
  </Modal>
);

type SheetBodyProps = Omit<DeleteConfirmSheetProps, "visible">;

const SheetBody = ({
  title,
  message,
  items,
  moreLabel,
  itemsLabel,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
}: SheetBodyProps) => {
  const reduceMotion = useReduceMotion();
  const insets = useSafeAreaInsets();
  const [scrim] = useState(() => new Animated.Value(0));
  const [rise] = useState(() => new Animated.Value(0));
  const [sheetHeight, setSheetHeight] = useState(0);
  const measured = sheetHeight > 0;

  useEffect(() => {
    if (!measured) return;
    if (reduceMotion) {
      scrim.setValue(1);
      rise.setValue(1);
      return;
    }
    const animation = Animated.parallel([
      Animated.timing(scrim, { toValue: 1, duration: motion.durationMedium, easing: STANDARD, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 1, duration: motion.sheetEnter, easing: STANDARD, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [measured, reduceMotion, rise, scrim]);

  const handleLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    if (!measured && nativeEvent.layout.height > 0) setSheetHeight(nativeEvent.layout.height);
  };

  const shown = items.slice(0, MAX_ITEMS);

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, { opacity: reduceMotion ? 1 : scrim }]}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        accessibilityRole="alert"
        aria-modal
        onLayout={handleLayout}
        style={[
          styles.sheet,
          {
            paddingBottom: theme.space.lg + insets.bottom,
            paddingLeft: theme.space.lg + insets.left,
            paddingRight: theme.space.lg + insets.right,
            // Antes da medição, a folha fica invisível para não piscar no lugar final.
            opacity: measured ? 1 : 0,
            transform: [
              { translateY: reduceMotion || !measured ? 0 : rise.interpolate({ inputRange: [0, 1], outputRange: [sheetHeight, 0] }) },
            ],
          },
        ]}
      >
        <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
        <View style={styles.handle} accessible={false} importantForAccessibility="no" />
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.headerTile}>
              <View style={styles.headerTint} />
              <MaterialSymbol name="delete_outline" color={theme.color.error} size={HEADER_ICON} />
            </View>
            <View style={styles.headerText}>
              <Text accessibilityRole="header" allowFontScaling style={styles.title}>
                {title}
              </Text>
              <Text allowFontScaling style={styles.message}>
                {message}
              </Text>
            </View>
          </View>
          <View accessibilityRole="list" accessibilityLabel={itemsLabel} style={styles.items}>
            {shown.map((item, index) => (
              <SheetItem key={item.key} item={item} index={index} reduceMotion={reduceMotion} play={measured} />
            ))}
            {moreLabel && items.length > MAX_ITEMS ? (
              <Text allowFontScaling style={styles.more}>
                {moreLabel}
              </Text>
            ) : null}
          </View>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              onPress={onCancel}
              style={({ pressed }) => [styles.action, styles.cancel, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
            >
              <Text allowFontScaling style={styles.cancelLabel}>
                {cancelLabel}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              onPress={onConfirm}
              style={({ pressed }) => [styles.action, styles.destructive, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
            >
              <MaterialSymbol name="delete_outline" color={theme.button.labelDestructive} size={theme.space.md + theme.space.sm / 2} />
              <Text allowFontScaling style={styles.destructiveLabel}>
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  scrim: { backgroundColor: theme.sheet.scrim },
  sheet: {
    maxHeight: "90%",
    paddingTop: theme.space.sm + theme.space.sm / 2,
    borderTopLeftRadius: theme.sheet.radius,
    borderTopRightRadius: theme.sheet.radius,
    borderTopWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    overflow: "hidden",
    boxShadow: theme.sheet.shadow,
  },
  handle: {
    alignSelf: "center",
    width: theme.sheet.handleWidth,
    height: theme.sheet.handleHeight,
    borderRadius: theme.sheet.handleHeight / 2,
    backgroundColor: cosmicBorders.sheet,
    marginBottom: theme.space.lg,
  },
  scroll: { flexGrow: 0 },
  content: { gap: theme.space.lg },
  header: { flexDirection: "row", alignItems: "center", gap: theme.space.md },
  headerTile: {
    width: HEADER_TILE,
    height: HEADER_TILE,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  headerTint: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: theme.color.error, opacity: CATEGORY_TINT_OPACITY },
  headerText: { flex: 1, minWidth: 0, gap: theme.space.sm / 2 },
  title: { ...theme.font.title, color: theme.color["on-surface"] },
  message: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  items: { gap: theme.space.sm },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: ITEM_GAP,
    minHeight: theme.target.minSize,
    paddingVertical: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: cosmicColors.sheet,
  },
  itemWithTile: { paddingLeft: theme.space.sm },
  ring: {
    width: TASK_RING,
    height: TASK_RING,
    borderRadius: TASK_RING / 2,
    borderWidth: theme.focus.ringWidth,
    borderColor: theme.color["border-control"],
  },
  itemText: { flex: 1, minWidth: 0 },
  itemTitle: { ...theme.font.body, color: theme.color["on-surface"] },
  itemDetail: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  more: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"], paddingLeft: theme.space.md },
  actions: { flexDirection: "row", gap: theme.space.sm },
  action: {
    flex: 1,
    minWidth: 0,
    minHeight: theme.button.minHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
    paddingVertical: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.button.radius,
  },
  cancel: { borderWidth: theme.border.widthThin, borderColor: theme.color["border-control"] },
  cancelLabel: { ...theme.font.label, color: theme.color["on-surface"], textAlign: "center" },
  destructive: { backgroundColor: theme.button.bgDestructive },
  destructiveLabel: { ...theme.font.label, fontWeight: theme.font.title.fontWeight, color: theme.button.labelDestructive, textAlign: "center" },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
});
