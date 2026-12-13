import { Pressable, StyleSheet, Text, View } from "react-native";
import { GradientSurface } from "./GradientSurface";
import { MaterialSymbol } from "./MaterialSymbol";
import { cosmicBorders, cosmicColors, cosmicGradients, themes, type OrbityTheme } from "../theme/tokens";
import { useLargeText } from "../theme/useLargeText";
import { useReduceMotion } from "../theme/useReduceMotion";

export type ProfileHeaderCardProps = {
  readonly name?: string;
  /** Linha abaixo do nome, como "Explorando Observatório de Índigo". Sem ela, só o nome aparece. */
  readonly subtitle?: string;
  readonly loading?: boolean;
  readonly onEditPress?: () => void;
  readonly theme?: OrbityTheme;
};

/** Texto curto exibido no lugar do nome enquanto o estudante ainda não o informou. */
export const EMPTY_NAME_PROMPT = "Seu nome";

/** Rótulo visível da ação do cartão: o lápis sozinho não diz o que faz (NIE-6). */
export const EDIT_LABEL = "Editar";

/**
 * Cartão de identificação do Perfil (#379): avatar com a inicial, nome, o planeta que o estudante explora
 * e o "Editar" visível. O cartão inteiro é o alvo de editar o nome. O nome quebra linha em vez de ser
 * cortado com o texto ampliado (#418), e o toque não encolhe o cartão com o movimento reduzido (#423).
 */
export const ProfileHeaderCard = ({
  name = "",
  subtitle,
  loading = false,
  onEditPress,
  theme = themes.cosmic,
}: ProfileHeaderCardProps) => {
  const styles = createStyles(theme);
  const reduceMotion = useReduceMotion();
  const largeText = useLargeText();
  const trimmedName = name.trim();
  const initialLetter = trimmedName.charAt(0).toUpperCase();
  const hasName = initialLetter !== "";

  if (loading) {
    return (
      <View
        style={styles.card}
        accessible
        accessibilityLabel="Carregando identificação do estudante"
        accessibilityState={{ busy: true }}
      >
        <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
        <View style={styles.avatarSkeleton} />
        <View style={styles.texts} importantForAccessibility="no-hide-descendants" aria-hidden>
          <View style={styles.nameSkeleton} />
          <View style={styles.roleSkeleton} />
        </View>
      </View>
    );
  }

  // O rótulo termina com o "Editar" visível (WCAG 2.5.3): quem usa comando de voz diz "Editar".
  const editPill = (
    <View style={styles.edit} importantForAccessibility="no-hide-descendants" aria-hidden>
      <MaterialSymbol name="edit" color={theme.color.focus} size={theme.space.lg - theme.primitive["space-4"]} />
      <Text allowFontScaling style={styles.editLabel}>
        {EDIT_LABEL}
      </Text>
    </View>
  );

  const label = [hasName ? trimmedName : EMPTY_NAME_PROMPT, subtitle, `${EDIT_LABEL} nome`].filter(Boolean).join(". ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Abre a edição do nome"
      onPress={onEditPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, pressed && !reduceMotion && styles.pressedScale]}
    >
      <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
      <View style={styles.avatar} accessible={false} importantForAccessibility="no-hide-descendants">
        <GradientSurface from={cosmicColors.actionHover} to={cosmicColors.action} />
        {hasName ? (
          <Text allowFontScaling={false} style={styles.initial}>
            {initialLetter}
          </Text>
        ) : (
          <MaterialSymbol name="person" filled color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
        )}
      </View>
      <View style={styles.texts}>
        <Text allowFontScaling style={hasName ? styles.name : styles.namePrompt}>
          {hasName ? trimmedName : EMPTY_NAME_PROMPT}
        </Text>
        {subtitle ? (
          <Text allowFontScaling style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
        {/* Com a fonte grande, "Editar" desce para baixo do texto e o nome usa a largura toda. */}
        {largeText ? editPill : null}
      </View>
      {largeText ? null : editPill}
    </Pressable>
  );
};

const createStyles = (theme: OrbityTheme) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: theme.target.minSize,
      gap: theme.space.md,
      padding: theme.space.md,
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.widthThin,
      borderColor: cosmicBorders.card,
      backgroundColor: cosmicColors.card,
      overflow: "hidden",
    },
    avatar: {
      alignSelf: "flex-start",
      width: theme.achievement.size,
      height: theme.achievement.size,
      borderRadius: theme.achievement.size / 2,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    // A inicial é decorativa: o nome completo vem logo ao lado, em texto real.
    initial: { ...theme.font.title, color: theme.color["on-surface"] },
    texts: { flex: 1, minWidth: 0, gap: theme.primitive["space-4"] },
    name: { ...theme.font.title, color: theme.color["on-surface"] },
    namePrompt: { ...theme.font.title, color: theme.color["on-surface-variant"] },
    subtitle: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
    // "Editar" visível: a pílula é parte do alvo do cartão, não um segundo botão.
    edit: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: theme.primitive["space-4"],
      paddingVertical: theme.primitive["space-4"],
      paddingHorizontal: theme.space.sm,
      borderRadius: theme.radius.md,
      borderWidth: theme.border.widthThin,
      borderColor: cosmicBorders.sheet,
      backgroundColor: cosmicColors.sheet,
    },
    editLabel: { ...theme.font.label, color: theme.color.focus },
    pressed: { opacity: theme.motion.opacityPressed },
    pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
    avatarSkeleton: {
      width: theme.achievement.size,
      height: theme.achievement.size,
      borderRadius: theme.achievement.size / 2,
      backgroundColor: theme.color["action-subtle"],
    },
    nameSkeleton: {
      width: "60%",
      height: theme.font.title.lineHeight,
      borderRadius: theme.radius.md,
      backgroundColor: theme.color["action-subtle"],
    },
    roleSkeleton: {
      width: "40%",
      height: theme.font.body.lineHeight,
      borderRadius: theme.radius.md,
      backgroundColor: theme.color["action-subtle"],
    },
  });
