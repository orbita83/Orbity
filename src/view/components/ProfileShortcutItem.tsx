import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { GradientSurface } from "./GradientSurface";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";
import { cosmicBorders, cosmicColors, cosmicGradients, themes, type OrbityTheme } from "../theme/tokens";
import { useLargeText } from "../theme/useLargeText";
import { useReduceMotion } from "../theme/useReduceMotion";

export type ProfileShortcutItemProps = {
  readonly icon: MaterialSymbolName;
  readonly title: string;
  /** O que o atalho faz, lido pelo leitor de tela depois do título. */
  readonly description: string;
  /** Resumo curto à direita, como "5 de 17" em Conquistas. Entra também no rótulo lido. */
  readonly value?: string;
  /** Abre fora do app (navegador): troca a seta pelo ícone de link externo (NOR-4). */
  readonly external?: boolean;
  /** Enquanto o destino abre: o atalho fica desabilitado e anuncia que está ocupado. */
  readonly busy?: boolean;
  /** Ação da ViewModel que abre o destino do atalho. */
  readonly onPress: () => void;
  readonly loading?: boolean;
  readonly theme?: OrbityTheme;
};

/** Atalho do Perfil (#379): quadro de ícone, título, resumo opcional à direita e seta (ou link externo). */
export const ProfileShortcutItem = ({ icon, title, description, onPress, loading = false, theme = themes.cosmic, ...rest }: ProfileShortcutItemProps) => {
  const styles = createStyles(theme);
  if (loading) {
    return (
      <View accessible accessibilityLabel={`Carregando atalho ${title}`} accessibilityState={{ busy: true }} style={styles.item}>
        <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
        <View style={styles.tileSkeleton} />
        <View importantForAccessibility="no-hide-descendants" aria-hidden style={styles.content}>
          <View style={styles.titleSkeleton} />
        </View>
      </View>
    );
  }

  return <ProfileShortcutLink icon={icon} title={title} description={description} onPress={onPress} theme={theme} {...rest} />;
};

// O skeleton desmonta este controle: seu foco local não sobrevive ao carregamento.
const ProfileShortcutLink = ({
  icon,
  title,
  description,
  value,
  external = false,
  busy = false,
  onPress,
  theme = themes.cosmic,
}: Omit<ProfileShortcutItemProps, "loading">) => {
  const [focused, setFocused] = useState(false);
  const reduceMotion = useReduceMotion();
  const largeText = useLargeText();
  const styles = createStyles(theme);
  return (
    <View style={[styles.focusRing, focused && styles.focused]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={value ? `${title}, ${value}` : title}
        accessibilityHint={description}
        accessibilityState={{ disabled: busy, busy }}
        disabled={busy}
        onPress={onPress}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.link}
      >
        {({ pressed }) => (
          <View style={[styles.item, busy && styles.busy, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}>
            <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
            <View style={styles.tile} accessible={false} importantForAccessibility="no-hide-descendants">
              <MaterialSymbol name={icon} filled color={theme.color.focus} size={theme.navbar.iconSize} />
            </View>
            {/* Com a fonte grande, o resumo desce para baixo do título, que fica com a largura toda. */}
            <View style={[styles.content, largeText ? styles.contentStacked : styles.contentRow]}>
              <Text allowFontScaling style={styles.title}>
                {title}
              </Text>
              {value ? (
                <Text allowFontScaling style={[styles.value, largeText && styles.valueStacked]}>
                  {value}
                </Text>
              ) : null}
            </View>
            <MaterialSymbol
              name={external ? "open_in_new" : "chevron_right"}
              color={cosmicColors.inactive}
              size={external ? theme.space.lg - theme.primitive["space-4"] : theme.navbar.iconSize}
            />
          </View>
        )}
      </Pressable>
    </View>
  );
};

const createStyles = (theme: OrbityTheme) =>
  StyleSheet.create({
    link: { minHeight: theme.target.minSize, borderRadius: theme.radius.lg },
    item: {
      flexDirection: "row",
      alignItems: "center",
      gap: theme.space.md,
      minHeight: theme.target.minSize,
      paddingVertical: theme.space.sm,
      paddingLeft: theme.space.sm,
      paddingRight: theme.space.sm,
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.widthThin,
      borderColor: cosmicBorders.card,
      backgroundColor: cosmicColors.card,
      overflow: "hidden",
    },
    tile: {
      width: theme.target.minSize,
      height: theme.target.minSize,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: theme.radius.md,
      borderWidth: theme.border.widthThin,
      borderColor: cosmicBorders.sheet,
      backgroundColor: theme.color["action-subtle"],
    },
    content: { flex: 1, minWidth: 0, gap: theme.primitive["space-4"] },
    contentRow: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
    contentStacked: { flexDirection: "column" },
    title: { ...theme.font["card-title"], color: theme.color["on-surface"], flexShrink: 1 },
    value: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"], flex: 1, textAlign: "right" },
    valueStacked: { flex: 0, textAlign: "left" },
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
    busy: { opacity: theme.button.opacityDisabled },
    pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
    tileSkeleton: {
      width: theme.target.minSize,
      height: theme.target.minSize,
      borderRadius: theme.radius.md,
      backgroundColor: theme.color["action-subtle"],
    },
    titleSkeleton: {
      width: "60%",
      height: theme.font["card-title"].lineHeight,
      borderRadius: theme.radius.md,
      backgroundColor: theme.color["action-subtle"],
    },
  });
