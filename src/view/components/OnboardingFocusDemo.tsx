import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { focusBlockReward, ONBOARDING_COPY } from "../onboardingCopy";
import { formatStardust } from "../stardustCopy";
import { cosmicColors, themes } from "../theme/tokens";
import { CoinIcon } from "./CoinIcon";
import { MaterialSymbol } from "./MaterialSymbol";
import { ProgressRing } from "./ProgressRing";

const theme = themes.cosmic;
const STEP_SIZE = theme.target.minSize + theme.space.sm;
const { durations, startMinutes, unit, decrease, increase, adjustable, minutesA11y, reward } = ONBOARDING_COPY.focus;
const LONGEST = durations[durations.length - 1];

export type OnboardingFocusDemoProps = { reduceMotion: boolean };

/**
 * Passo 3 do onboarding: o seletor de duração do Modo Foco, com as mesmas durações do app. Mudar os
 * minutos enche o anel e mostra quanta poeira estelar o bloco rende. Nada aqui inicia uma sessão.
 */
export const OnboardingFocusDemo = ({ reduceMotion }: OnboardingFocusDemoProps) => {
  const [index, setIndex] = useState(() => Math.max(0, durations.indexOf(startMinutes)));
  const minutes = durations[index];
  const amount = focusBlockReward(minutes);
  const step = (delta: number) => setIndex((current) => Math.min(durations.length - 1, Math.max(0, current + delta)));

  return (
    <View style={styles.root}>
      <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.ring}>
        {/* `paused` desliga só a luz líquida, que o ODS reserva ao anel da Tela Inicial; o preenchimento continua animado. */}
        <ProgressRing ratio={minutes / LONGEST} label={unit} reduceMotion={reduceMotion} paused />
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={adjustable}
        accessibilityValue={{ text: minutesA11y.replace("{minutes}", String(minutes)) }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === "increment") step(1);
          if (event.nativeEvent.actionName === "decrement") step(-1);
        }}
        style={styles.stepper}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={decrease}
          accessibilityState={{ disabled: index <= 0 }}
          disabled={index <= 0}
          onPress={() => step(-1)}
          style={({ pressed }) => [styles.stepButton, index <= 0 && styles.disabled, pressed && styles.pressed]}
        >
          <MaterialSymbol name="remove" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
        </Pressable>
        <View style={styles.valueRow}>
          <Text allowFontScaling style={styles.value}>
            {minutes}
          </Text>
          <Text allowFontScaling style={styles.unit}>
            {unit}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={increase}
          accessibilityState={{ disabled: index >= durations.length - 1 }}
          disabled={index >= durations.length - 1}
          onPress={() => step(1)}
          style={({ pressed }) => [styles.stepButton, index >= durations.length - 1 && styles.disabled, pressed && styles.pressed]}
        >
          <MaterialSymbol name="add" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
        </Pressable>
      </View>
      {/* Região ativa já montada: a poeira do bloco é anunciada quando a duração muda, sem mover o foco (WCAG 4.1.3). */}
      <View accessible accessibilityRole="text" accessibilityLiveRegion="polite" accessibilityLabel={formatStardust(amount)} style={styles.rewardRow}>
        <CoinIcon size="text" />
        <Text allowFontScaling style={styles.rewardText}>
          {reward.replace("{amount}", String(amount))}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignSelf: "stretch", alignItems: "center", gap: theme.space.md },
  ring: { alignItems: "center", justifyContent: "center" },
  stepper: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stepButton: {
    width: STEP_SIZE,
    height: STEP_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: STEP_SIZE / 2,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: cosmicColors.sheet,
  },
  disabled: { opacity: theme.button.opacityDisabled },
  pressed: { opacity: theme.motion.opacityPressed },
  valueRow: { flexDirection: "row", flexShrink: 1, flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", gap: theme.primitive["space-4"] },
  value: { ...theme.font.streak, fontVariant: ["tabular-nums"], color: theme.color["on-surface"] },
  unit: { ...theme.font.body, fontWeight: theme.font.label.fontWeight, color: theme.color["on-surface-variant"] },
  rewardRow: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  rewardText: { ...theme.font.label, color: theme.color["on-surface"] },
});
