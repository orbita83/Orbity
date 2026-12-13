import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { GradientSurface } from "./GradientSurface";
import { MaterialSymbol } from "./MaterialSymbol";
import { RingedPlanetIcon } from "./RingedPlanetIcon";
import { cosmicBorders, cosmicColors, cosmicGradients, themes, type OrbityTheme } from "../theme/tokens";
import { useLargeText } from "../theme/useLargeText";
import { useReduceMotion } from "../theme/useReduceMotion";

export type ProfileCosmosSummary = {
  readonly worldName: string;
  readonly constellationName: string;
  readonly constellationLit: number;
  readonly constellationTotal: number;
};

export type ProfileCosmosCardProps = {
  readonly cosmos: ProfileCosmosSummary;
  /** Ação da ViewModel que abre o Cosmos. */
  readonly onPress: () => void;
  readonly theme?: OrbityTheme;
};

/**
 * Cartão "Seu cosmos" do Perfil (#379): o planeta que o estudante explora e a constelação em andamento,
 * com os pontos das estrelas acesas (dourado e preenchido) e a contagem em texto, que não depende da cor.
 * Abre o Cosmos.
 */
export const ProfileCosmosCard = ({ cosmos, onPress, theme = themes.cosmic }: ProfileCosmosCardProps) => {
  const [focused, setFocused] = useState(false);
  const reduceMotion = useReduceMotion();
  const largeText = useLargeText();
  const styles = createStyles(theme);
  const { worldName, constellationName, constellationLit, constellationTotal } = cosmos;
  const progress = `${constellationName} ${constellationLit}/${constellationTotal}`;

  return (
    <View style={[styles.focusRing, focused && styles.focused]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Seu cosmos: ${worldName}. Constelação ${constellationName}, ${constellationLit} de ${constellationTotal} estrelas`}
        accessibilityHint="Abre o Cosmos"
        onPress={onPress}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.link}
      >
        {({ pressed }) => (
          <View style={[styles.card, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}>
            <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
            {/* O planeta é decorativo: com a fonte grande, sai para o nome do planeta caber sem partir. */}
            {largeText ? null : <RingedPlanetIcon size={theme.achievement.size} />}
            <View style={styles.texts}>
              <Text allowFontScaling style={styles.overline}>
                Seu cosmos
              </Text>
              <Text allowFontScaling style={styles.world}>
                {worldName}
              </Text>
              <View style={styles.progressRow}>
                <View style={styles.dots} importantForAccessibility="no-hide-descendants" aria-hidden>
                  {Array.from({ length: constellationTotal }, (_, index) => (
                    <View
                      key={index}
                      testID={index < constellationLit ? "cosmos-star-lit" : "cosmos-star"}
                      style={[styles.dot, index < constellationLit && styles.dotLit]}
                    />
                  ))}
                </View>
                <Text allowFontScaling style={styles.progress}>
                  {progress}
                </Text>
              </View>
            </View>
            <MaterialSymbol name="chevron_right" color={cosmicColors.inactive} size={theme.navbar.iconSize} />
          </View>
        )}
      </Pressable>
    </View>
  );
};

const createStyles = (theme: OrbityTheme) => {
  const DOT = theme.primitive["space-8"];
  return StyleSheet.create({
    link: { minHeight: theme.target.minSize, borderRadius: theme.radius.lg },
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: theme.space.md,
      minHeight: theme.target.minSize,
      padding: theme.space.md,
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.widthThin,
      borderColor: cosmicBorders.card,
      backgroundColor: cosmicColors.card,
      overflow: "hidden",
    },
    texts: { flex: 1, minWidth: 0, gap: theme.primitive["space-4"] },
    overline: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
    world: { ...theme.font["card-title"], color: theme.color["on-surface"] },
    progressRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.sm },
    dots: { flexDirection: "row", gap: theme.primitive["space-4"] },
    dot: {
      width: DOT,
      height: DOT,
      borderRadius: DOT / 2,
      borderWidth: theme.border.widthThin,
      borderColor: cosmicColors.inactive,
    },
    dotLit: { backgroundColor: cosmicColors.streakFlame, borderColor: cosmicColors.streakFlame },
    progress: { ...theme.font.label, color: theme.color["on-surface-variant"] },
    // Contorno de foco de 2 dp afastado 2 dp do card (06-acessibilidade.md).
    focusRing: {
      borderWidth: theme.focus.ringWidth,
      borderColor: theme.color.surface,
      padding: theme.focus.ringOffset,
      margin: -(theme.focus.ringWidth + theme.focus.ringOffset),
      borderRadius: theme.radius.lg + theme.focus.ringOffset + theme.focus.ringWidth,
    },
    focused: { borderColor: theme.color.focus },
    pressed: { opacity: theme.motion.opacityPressed },
    pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
  });
};
