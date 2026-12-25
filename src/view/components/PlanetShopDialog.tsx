import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { COSMOS_COPY, cosmosA11y } from "../cosmosCopy";
import { planetImages } from "../planetImages";
import { cosmicBorders, cosmicColors as colors, cosmicGradients, themes } from "../theme/tokens";
import { GradientSurface } from "./GradientSurface";
import { MaterialSymbol } from "./MaterialSymbol";
import { RingedPlanetIcon } from "./RingedPlanetIcon";

const theme = themes.cosmic;
const DIALOG_MAX_WIDTH = theme.size.dialogIcon * 5;

export type PlanetShopItem = {
  id: string;
  name: string;
  worldId: keyof typeof planetImages;
  worldName: string;
  /** Estrelas acesas e total da constelação: o planeta é revelado quando estão todas acesas. */
  lit: number;
  total: number;
  /** Astro inicial (Observatório de Índigo): sem constelação nem cadeado, sempre disponível (#611). */
  alwaysAvailable?: boolean;
};

type ShopButtonProps = {
  items: readonly PlanetShopItem[];
  selectedIndex: number;
  disabled?: boolean;
  onPress: () => void;
};

const isDone = (item: PlanetShopItem) => item.alwaysAvailable === true || item.lit === item.total;

const cardLabel = (item: PlanetShopItem) =>
  item.alwaysAvailable
    ? cosmosA11y.shopCardAlwaysAvailable(item.worldName)
    : cosmosA11y.shopCard(item.name, item.worldName, item.lit, item.total);

const statusCaption = (item: PlanetShopItem) =>
  item.alwaysAvailable
    ? COSMOS_COPY.shopAlwaysAvailable
    : isDone(item)
      ? COSMOS_COPY.shopDone
      : `${item.name} · ${item.lit}/${item.total}`;

const LockBadge = () => (
  <View style={styles.lockLayer}>
    <View style={styles.lockBadge}>
      <MaterialSymbol name="lock" color={colors.iconAccent} size={theme.space.md} />
    </View>
  </View>
);

/** Botão "Meus astros" no topo do Cosmos: abre o pop-up com os planetas e mostra o planeta escolhido. */
export const ShopButton = ({ items, selectedIndex, disabled = false, onPress }: ShopButtonProps) => {
  const done = items.filter(isDone).length;
  const current = items[selectedIndex];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={cosmosA11y.shopButton(done, items.length)}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, disabled && styles.dimmed, pressed && styles.pressed]}
    >
      <GradientSurface from={cosmicGradients.action[0]} to={cosmicGradients.action[1]} diagonal />
      <View style={styles.buttonIcon}>
        <RingedPlanetIcon size={theme.target.minSize - theme.space.sm} />
      </View>
      <View style={styles.buttonText}>
        <Text allowFontScaling style={styles.buttonTitle}>
          {COSMOS_COPY.shop}
        </Text>
        <Text allowFontScaling style={styles.buttonSubtitle}>
          {COSMOS_COPY.shopSubtitle(done, items.length)}
        </Text>
      </View>
      {current ? (
        <View>
          <Image accessible={false} source={planetImages[current.worldId]} resizeMode="contain" style={styles.thumb} />
          {!isDone(current) && <LockBadge />}
        </View>
      ) : null}
    </Pressable>
  );
};

type PlanetShopDialogProps = {
  visible: boolean;
  items: readonly PlanetShopItem[];
  selectedIndex: number;
  reduceMotion: boolean;
  onSelect: (index: number) => void;
  onClose: () => void;
  /** Título do pop-up; "Meus astros" no Cosmos. */
  title?: string;
  /** Rótulo do "✕". */
  closeLabel?: string;
  /**
   * Astros bloqueados ficam visíveis, mas não podem ser escolhidos (Modo Foco, #611). No Cosmos, escolher
   * um bloqueado leva ao preview dele, para revelá-lo.
   */
  lockedDisabled?: boolean;
  /** Dica lida pelo leitor de tela num astro bloqueado e desabilitado. */
  lockedHint?: string;
};

/**
 * Pop-up da "Meus astros" (modal.md, variante Seleção): grade de duas colunas que rola para baixo.
 * Planeta já revelado mostra a imagem plena; o que falta revelar fica esmaecido, com cadeado e o
 * progresso da constelação. Escolher fecha o pop-up e leva o planeta ao preview.
 */
export const PlanetShopDialog = ({
  visible,
  items,
  selectedIndex,
  reduceMotion,
  onSelect,
  onClose,
  title = COSMOS_COPY.shop,
  closeLabel = COSMOS_COPY.shopClose,
  lockedDisabled = false,
  lockedHint,
}: PlanetShopDialogProps) => (
  <Modal
    visible={visible}
    transparent
    animationType={reduceMotion ? "none" : "fade"}
    supportedOrientations={["portrait", "landscape"]}
    onRequestClose={onClose}
    statusBarTranslucent
  >
    <View style={styles.scrim}>
      {/* O véu recebe o toque fora e fecha; o leitor de tela usa o botão Fechar. */}
      <Pressable
        testID="planet-shop-scrim"
        accessible={false}
        importantForAccessibility="no"
        tabIndex={-1}
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View accessibilityViewIsModal aria-modal style={styles.surface}>
        <View style={styles.header}>
          <RingedPlanetIcon size={theme.navbar.iconSize + theme.space.sm} />
          <Text accessibilityRole="header" allowFontScaling style={styles.title}>
            {title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={closeLabel}
            onPress={onClose}
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}
          >
            <MaterialSymbol name="close" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
          </Pressable>
        </View>
        <ScrollView
          testID="planet-shop-scroll"
          contentContainerStyle={styles.grid}
          accessibilityRole="radiogroup"
          accessibilityLabel={title}
        >
          {items.map((item, index) => {
            const done = isDone(item);
            const selected = index === selectedIndex;
            const disabled = lockedDisabled && !done;
            return (
              <Pressable
                key={item.id}
                testID={`planet-shop-card-${item.worldId}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, disabled }}
                accessibilityLabel={cardLabel(item)}
                accessibilityHint={disabled ? lockedHint : undefined}
                disabled={disabled}
                onPress={() => onSelect(index)}
                style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
              >
                <View>
                  <Image
                    accessible={false}
                    source={planetImages[item.worldId]}
                    resizeMode="contain"
                    style={[styles.planet, !done && styles.dimmed]}
                  />
                  {!done && <LockBadge />}
                </View>
                <Text allowFontScaling style={[styles.name, selected && styles.selectedName]}>
                  {item.worldName}
                </Text>
                {/* Revelado: estrela cheia e "Desbloqueado"; bloqueado: cadeado e estrelas acesas (ODS 1.4). */}
                <View style={styles.status}>
                  <MaterialSymbol
                    name={done ? "star" : "lock"}
                    filled={done}
                    color={done ? colors.streakFlame : colors.iconAccent}
                    size={theme.space.md}
                  />
                  <Text allowFontScaling style={styles.caption}>
                    {statusCaption(item)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  button: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    padding: theme.space.sm,
    paddingLeft: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    overflow: "hidden",
  },
  buttonIcon: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.target.minSize / 2,
    backgroundColor: theme.color.scrim,
  },
  buttonText: { flex: 1, minWidth: 0 },
  buttonTitle: { ...theme.font["card-title"], color: theme.color["on-action"] },
  buttonSubtitle: { ...theme.font.caption, color: theme.color["on-action"] },
  thumb: { width: theme.target.minSize, height: theme.target.minSize },
  scrim: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: theme.space.lg,
    backgroundColor: theme.color.scrim,
  },
  surface: {
    width: "100%",
    maxWidth: DIALOG_MAX_WIDTH,
    maxHeight: "85%",
    gap: theme.space.sm,
    paddingHorizontal: theme.space.md,
    paddingBottom: theme.space.md,
    paddingTop: theme.space.sm,
    borderRadius: theme.radius.sheet,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
    boxShadow: theme.shadow.modal,
  },
  header: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  title: { ...theme.font.title, color: theme.color["on-surface"], flex: 1 },
  close: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
  card: {
    flexBasis: "46%",
    flexGrow: 1,
    alignItems: "center",
    gap: theme.primitive["space-4"],
    padding: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: colors.borderControl,
    backgroundColor: colors.card,
  },
  selected: { backgroundColor: colors.track, borderColor: colors.focus },
  pressed: { opacity: theme.motion.opacityPressed },
  planet: { width: theme.size.dialogIcon, height: theme.size.dialogIcon },
  dimmed: { opacity: theme.button.opacityDisabled },
  lockLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  lockBadge: {
    width: theme.space.lg,
    height: theme.space.lg,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.space.lg / 2,
    backgroundColor: colors.card,
    borderWidth: theme.border.widthThin,
    borderColor: colors.iconAccent,
  },
  name: { ...theme.font.body, color: colors.text, textAlign: "center" },
  // Indicador além da cor (WCAG 1.4.1): o planeta escolhido fica em negrito.
  selectedName: { fontWeight: theme.font.title.fontWeight },
  status: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  caption: { ...theme.font.label, color: colors.muted },
});
