import { Pressable, StyleSheet, Text, View } from "react-native";
import { COSMOS_COPY, starAccessibilityLabel, starName, starOrigin } from "../cosmosCopy";
import type { CosmosNode } from "../cosmosGraph";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { MaterialSymbol } from "./MaterialSymbol";
import { CosmosStarIcon } from "./CosmosStarDetail";

const theme = themes.cosmic;
const CARD_MIN_HEIGHT = 64;

export type CosmosStarListProps = {
  /** Estrelas em ordem cronológica; a lista mostra a mais recente primeiro. */
  nodes: readonly CosmosNode[];
  onOpen: (id: string) => void;
};

/**
 * As mesmas estrelas do grafo em cards: alternativa sem gesto de arrastar e com alvos de 48 dp ou mais
 * (WCAG 2.5.1 e 2.5.8). Tocar abre a constelação com a estrela selecionada.
 */
export const CosmosStarList = ({ nodes, onOpen }: CosmosStarListProps) => (
  <View style={styles.list}>
    {[...nodes].reverse().map((node) => (
      <Pressable
        key={node.id}
        accessibilityRole="button"
        accessibilityLabel={starAccessibilityLabel(node)}
        accessibilityHint={COSMOS_COPY.seeInGraph}
        onPress={() => onOpen(node.id)}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.tile}>
          <CosmosStarIcon kind={node.kind} size={theme.space.lg - theme.space.sm / 2} />
        </View>
        <View style={styles.texts}>
          <Text allowFontScaling style={styles.name}>{starName(node.order)}</Text>
          <Text allowFontScaling style={styles.detail}>{starOrigin(node)}</Text>
        </View>
        <MaterialSymbol name="chevron_right" color={cosmicColors.inactive} size={theme.space.lg} />
      </Pressable>
    ))}
  </View>
);

const styles = StyleSheet.create({
  list: { gap: theme.space.sm },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md - theme.space.sm / 2,
    minHeight: CARD_MIN_HEIGHT,
    paddingVertical: theme.space.sm,
    paddingLeft: theme.space.md - theme.space.sm / 2,
    paddingRight: theme.space.sm,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: theme.color["surface-variant"],
  },
  pressed: { opacity: theme.feedback.pressedOpacity },
  tile: {
    width: theme.target.minSize - theme.space.sm,
    height: theme.target.minSize - theme.space.sm,
    borderRadius: theme.radius.md,
    backgroundColor: cosmicColors.track,
    alignItems: "center",
    justifyContent: "center",
  },
  texts: { flex: 1, minWidth: 0 },
  name: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  detail: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
});
