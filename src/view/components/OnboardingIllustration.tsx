import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { formatStreakSummary, ONBOARDING_COPY } from "../onboardingCopy";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { CosmicIcon } from "./CosmicIcon";
import { MaterialSymbol } from "./MaterialSymbol";
import { PlanetIllustration } from "./PlanetIllustration";
import { PlanetStreakView } from "./PlanetStreakView";
import { StrikeText } from "./StrikeText";

const theme = themes.cosmic;
const ARTBOARD = 280;
// Campo de estrelas do passo 4: deixa embaixo a altura de um alvo de toque para o selo de foco, que fica no
// fluxo do layout (sem coordenadas fixas) e cresce com a fonte sem cobrir as estrelas (#400).
const STAR_FIELD_HEIGHT = ARTBOARD - theme.target.minSize;

export type OnboardingIllustrationProps = {
  /** Passo do onboarding (1 a 4); cada um tem a sua ilustração. */
  step: number;
};

type TaskExampleProps = { title: string; detail: string; done?: boolean };

const TaskExample = ({ title, detail, done = false }: TaskExampleProps) => (
  <View style={styles.exampleCard}>
    <View style={[styles.checkCircle, done ? styles.checkCircleDone : styles.checkCircleOpen]}>
      {done ? <MaterialSymbol name="check" color={theme.color["on-action"]} size={16} /> : null}
    </View>
    <View style={styles.exampleText}>
      <StrikeText text={title} struck={done} style={[styles.exampleTitle, done && styles.exampleTitleDone]} />
      <Text allowFontScaling style={styles.exampleDetail}>{detail}</Text>
    </View>
  </View>
);

// Planeta parado do protótipo (0.4): sem shader e sem movimento, só o planeta com o anel.
const WelcomeIllustration = () => (
  <View pointerEvents="none" style={styles.frame}>
    <PlanetIllustration bare />
  </View>
);

const PlanIllustration = () => {
  const { doneTask, openTask, routine } = ONBOARDING_COPY.plan;
  return (
    <View style={styles.planList}>
      <TaskExample title={doneTask.title} detail={doneTask.detail} done />
      <TaskExample title={openTask.title} detail={openTask.detail} />
      <View style={styles.exampleCard}>
        <View style={styles.routineTile}>
          <MaterialSymbol name="autorenew" color={cosmicColors.focus} size={24} />
        </View>
        <View style={styles.exampleText}>
          <Text allowFontScaling style={styles.exampleTitle}>{routine.title}</Text>
          <Text allowFontScaling style={styles.exampleDetail}>{routine.detail}</Text>
        </View>
      </View>
    </View>
  );
};

const StreakIllustration = () => {
  const { weekdays, activeDays } = ONBOARDING_COPY.streak;
  return (
    <View style={styles.streakBoard}>
      <PlanetStreakView days={activeDays} size={ARTBOARD - theme.space.lg * 2 - theme.space.sm * 2} still />
      <View style={styles.week}>
        {weekdays.map((label, index) => (
          <View key={`${label}-${index}`} style={styles.weekDay}>
            <View style={[styles.weekDot, index < activeDays ? styles.weekDotActive : styles.weekDotIdle]} />
            <Text allowFontScaling style={styles.weekLabel}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const STARS = [
  { x: 48, y: 196, r: 10, earned: true },
  { x: 104, y: 120, r: 12, earned: true },
  { x: 170, y: 150, r: 10, earned: true },
  { x: 222, y: 72, r: 8, earned: false },
  { x: 210, y: 214, r: 8, earned: false },
] as const;

const CosmosIllustration = () => (
  <View style={styles.cosmosBoard}>
    <Svg width={ARTBOARD} height={STAR_FIELD_HEIGHT} viewBox={`0 0 ${ARTBOARD} ${STAR_FIELD_HEIGHT}`}>
      <Path d="M48 196 L104 120 L170 150 L222 72 M170 150 L210 214" stroke={cosmicBorders.sheet} strokeWidth={2} fill="none" />
      <Path d="M48 196 L104 120 L170 150" stroke={cosmicColors.focus} strokeWidth={2} fill="none" />
      {STARS.map((star) => (
        <Circle
          key={`${star.x}-${star.y}`}
          cx={star.x}
          cy={star.y}
          r={star.r}
          fill={star.earned ? cosmicColors.unlocked : cosmicColors.track}
          stroke={star.earned ? undefined : cosmicBorders.sheet}
          strokeWidth={star.earned ? undefined : 2}
        />
      ))}
    </Svg>
    <View style={styles.focusChip}>
      <CosmicIcon name="timer" color={cosmicColors.focus} size={20} />
      <Text allowFontScaling style={styles.focusChipLabel}>{ONBOARDING_COPY.focus.chip}</Text>
    </View>
  </View>
);

/**
 * Ilustração de cada passo do onboarding (telas 0.1 a 0.4 do protótipo). Decorativa: o significado vai no
 * título e no texto do passo; cada ilustração é uma imagem só, com o resumo do exemplo lido pelo leitor de tela.
 */
export const OnboardingIllustration = ({ step }: OnboardingIllustrationProps) => {
  if (step === 2) {
    return (
      // Os cartões têm texto que cresce com a fonte: o quadro tem altura mínima, não fixa (WCAG 1.4.4).
      <View accessible accessibilityRole="image" accessibilityLabel={ONBOARDING_COPY.plan.summary} style={styles.textFrame}>
        <PlanIllustration />
      </View>
    );
  }
  if (step === 3) {
    // Uma imagem só, com os dias marcados por extenso, em vez de sete letras soltas (#400).
    // Altura mínima (não fixa) para os rótulos da semana acompanharem a fonte ampliada (WCAG 1.4.4, #414).
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={formatStreakSummary()} style={styles.textFrame}>
        <StreakIllustration />
      </View>
    );
  }
  if (step === 4) {
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={ONBOARDING_COPY.focus.summary} style={styles.textFrame}>
        <CosmosIllustration />
      </View>
    );
  }
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={ONBOARDING_COPY.welcome} style={styles.frame}>
      <WelcomeIllustration />
    </View>
  );
};

const styles = StyleSheet.create({
  frame: { width: ARTBOARD, height: ARTBOARD },
  textFrame: { width: ARTBOARD, minHeight: ARTBOARD },
  artboard: { width: ARTBOARD, height: ARTBOARD, alignItems: "center", justifyContent: "center" },
  streakBoard: { width: ARTBOARD, minHeight: ARTBOARD, alignItems: "center", justifyContent: "center", gap: theme.space.sm },
  planList: { flex: 1, justifyContent: "center", gap: theme.space.sm },
  exampleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md - theme.space.sm / 2,
    paddingVertical: theme.space.md - theme.space.sm / 2,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: theme.color["surface-variant"],
  },
  checkCircle: {
    width: theme.space.lg,
    height: theme.space.lg,
    borderRadius: theme.space.md - theme.space.sm / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleDone: { backgroundColor: theme.color.action },
  checkCircleOpen: { borderWidth: theme.focus.ringWidth, borderColor: cosmicColors.focus },
  routineTile: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: cosmicColors.track,
    alignItems: "center",
    justifyContent: "center",
  },
  exampleText: { flex: 1 },
  exampleTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  exampleTitleDone: { color: theme.color["on-surface-variant"] },
  exampleDetail: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  week: { width: "100%", paddingHorizontal: theme.space.lg, flexDirection: "row", justifyContent: "space-between" },
  weekDay: { alignItems: "center", gap: theme.space.sm / 2 },
  weekDot: { width: theme.space.lg, height: theme.space.lg, borderRadius: theme.space.md - theme.space.sm / 2, borderWidth: theme.focus.ringWidth },
  weekDotActive: { backgroundColor: theme.color.action, borderColor: theme.color.action },
  weekDotIdle: { backgroundColor: theme.color["surface-variant"], borderColor: cosmicBorders.sheet },
  weekLabel: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  cosmosBoard: { width: ARTBOARD, alignItems: "center" },
  focusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingVertical: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: theme.color["surface-variant"],
  },
  focusChipLabel: { ...theme.font.label, color: theme.color["on-surface"] },
});
