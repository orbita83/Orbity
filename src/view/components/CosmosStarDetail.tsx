import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { COSMOS_COPY, starFact, starName, starOrigin } from "../cosmosCopy";
import type { CosmosNode } from "../cosmosGraph";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
export const COSMOS_STAR_PATH = "M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z";
const ICON_SIZE = 22;

/** Ícone da estrela: ponto para sequência e estrela de 4 pontas para conquista (a forma diferencia além da cor). */
export const CosmosStarIcon = ({ kind, size = ICON_SIZE }: { kind: CosmosNode["kind"]; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
    {kind === "achievement" ? (
      <Path d={COSMOS_STAR_PATH} fill={cosmicColors.focus} />
    ) : (
      <Circle cx={12} cy={12} r={5} fill={cosmicColors.focus} />
    )}
  </Svg>
);

export type CosmosStarDetailProps = {
  node: CosmosNode;
  onClose: () => void;
};

/** Detalhe da estrela tocada (FL-0012): nome, origem, data e uma curiosidade astronômica. */
export const CosmosStarDetail = ({ node, onClose }: CosmosStarDetailProps) => (
  <View accessibilityLiveRegion="polite" style={styles.card}>
    <View style={styles.header}>
      <View style={styles.tile}>
        <CosmosStarIcon kind={node.kind} />
      </View>
      <View style={styles.titles}>
        <Text accessibilityRole="header" allowFontScaling style={styles.name}>{starName(node.order)}</Text>
        <Text allowFontScaling style={styles.origin}>{starOrigin(node)}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={COSMOS_COPY.closeDetail}
        onPress={onClose}
        style={({ pressed }) => [styles.close, pressed && styles.pressed]}
      >
        <MaterialSymbol name="close" color={theme.color["on-surface"]} size={theme.space.lg} />
      </Pressable>
    </View>
    <Text allowFontScaling style={styles.fact}>{starFact(node.order)}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    position: "absolute",
    left: theme.space.sm,
    right: theme.space.sm,
    bottom: theme.space.sm,
    gap: theme.space.sm,
    paddingTop: theme.space.md,
    paddingLeft: theme.space.md,
    paddingRight: theme.space.sm,
    paddingBottom: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: cosmicColors.sheet,
    boxShadow: theme.shadow.barTop,
  },
  header: { flexDirection: "row", alignItems: "flex-start", gap: theme.space.md - theme.space.sm / 2 },
  tile: {
    width: theme.space.lg + theme.space.md,
    height: theme.space.lg + theme.space.md,
    borderRadius: theme.radius.md,
    backgroundColor: cosmicColors.track,
    alignItems: "center",
    justifyContent: "center",
  },
  titles: { flex: 1, minWidth: 0 },
  name: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  origin: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  close: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    marginTop: -(theme.space.md - theme.space.sm / 2),
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: theme.feedback.pressedOpacity },
  fact: { ...theme.font["body-sm"], color: theme.color["on-surface"], paddingRight: theme.space.sm },
});
