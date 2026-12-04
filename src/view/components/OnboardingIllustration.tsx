import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { ONBOARDING_COPY } from "../onboardingCopy";
import { PLANET_SPHERE_RATIO } from "../proceduralPlanetShader";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { CosmicIcon } from "./CosmicIcon";
import { MaterialSymbol } from "./MaterialSymbol";
import { PLANET_SPHERE } from "./PlanetIllustration";
import { PlanetStreakView } from "./PlanetStreakView";
import { ProceduralPlanet } from "./ProceduralPlanet";

const theme = themes.cosmic;
const ARTBOARD = 280;
// Mesmo planeta em 2.5D (shader) da Início e do passo 3; o quadro cresce para a esfera ficar do tamanho da arte.
const PLANET_SIDE = Math.round((PLANET_SPHERE.r * 2) / PLANET_SPHERE_RATIO);

export type OnboardingIllustrationProps = {
  /** Passo do onboarding (1 a 4); cada um tem a sua ilustração. */
  step: number;
  reduceMotion?: boolean;
};

type TaskExampleProps = { title: string; detail: string; done?: boolean };

const TaskExample = ({ title, detail, done = false }: TaskExampleProps) => (
  <View style={styles.exampleCard}>
    <View style={[styles.checkCircle, done ? styles.checkCircleDone : styles.checkCircleOpen]}>
      {done ? <MaterialSymbol name="check" color={theme.color["on-action"]} size={16} /> : null}
    </View>
    <View style={styles.exampleText}>
      <Text allowFontScaling style={[styles.exampleTitle, done && styles.exampleTitleDone]}>{title}</Text>
      <Text allowFontScaling style={styles.exampleDetail}>{detail}</Text>
    </View>
  </View>
);

const WelcomeIllustration = ({ reduceMotion }: { reduceMotion: boolean }) => (
  <View pointerEvents="none" style={styles.welcomePlanet}>
    <ProceduralPlanet size={PLANET_SIDE} still={reduceMotion} />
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

const StreakIllustration = ({ reduceMotion }: { reduceMotion: boolean }) => {
  const { weekdays, activeDays } = ONBOARDING_COPY.streak;
  return (
    <View style={styles.artboard}>
      <PlanetStreakView days={activeDays} size={ARTBOARD - theme.space.lg * 2 - theme.space.sm * 2} reduceMotion={reduceMotion} />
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
  <View style={styles.artboard}>
    <Svg width={ARTBOARD} height={ARTBOARD} viewBox={`0 0 ${ARTBOARD} ${ARTBOARD}`} style={StyleSheet.absoluteFill}>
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
 * título e no texto do passo; o resumo do exemplo é lido pelo leitor de tela.
 */
export const OnboardingIllustration = ({ step, reduceMotion = false }: OnboardingIllustrationProps) => {
  if (step === 2) {
    return (
      // Os cartões têm texto que cresce com a fonte: o quadro tem altura mínima, não fixa (WCAG 1.4.4).
      <View accessible accessibilityRole="image" accessibilityLabel={ONBOARDING_COPY.plan.summary} style={styles.textFrame}>
        <PlanIllustration />
      </View>
    );
  }
  if (step === 3) {
    return (
      <View style={styles.frame}>
        <StreakIllustration reduceMotion={reduceMotion} />
      </View>
    );
  }
  if (step === 4) {
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={ONBOARDING_COPY.focus.summary} style={styles.frame}>
        <CosmosIllustration />
      </View>
    );
  }
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={ONBOARDING_COPY.welcome} style={styles.frame}>
      <WelcomeIllustration reduceMotion={reduceMotion} />
    </View>
  );
};

const styles = StyleSheet.create({
  frame: { width: ARTBOARD, height: ARTBOARD },
  textFrame: { width: ARTBOARD, minHeight: ARTBOARD },
  artboard: { width: ARTBOARD, height: ARTBOARD, alignItems: "center", justifyContent: "center" },
  welcomePlanet: {
    position: "absolute",
    left: (ARTBOARD - PLANET_SIDE) / 2,
    top: (ARTBOARD - PLANET_SIDE) / 2,
  },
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
  exampleTitleDone: { textDecorationLine: "line-through", color: theme.color["on-surface-variant"] },
  exampleDetail: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  week: { position: "absolute", left: theme.space.lg, right: theme.space.lg, bottom: 0, flexDirection: "row", justifyContent: "space-between" },
  weekDay: { alignItems: "center", gap: theme.space.sm / 2 },
  weekDot: { width: theme.space.lg, height: theme.space.lg, borderRadius: theme.space.md - theme.space.sm / 2, borderWidth: theme.focus.ringWidth },
  weekDotActive: { backgroundColor: theme.color.action, borderColor: theme.color.action },
  weekDotIdle: { backgroundColor: theme.color["surface-variant"], borderColor: cosmicBorders.sheet },
  weekLabel: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  focusChip: {
    position: "absolute",
    left: 70,
    top: 228,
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
