import { type ComponentRef, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatWeekSummary, ONBOARDING_COPY } from "../onboardingCopy";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { CheckCircle } from "./CheckCircle";
import { CoinBalance } from "./CoinBalance";
import { CoinFlight, type CoinFlightRequest } from "./CoinFlight";
import { MaterialSymbol } from "./MaterialSymbol";
import { StrikeText } from "./StrikeText";

const theme = themes.cosmic;
const DAY_DOT = theme.space.lg;
const { tasks, completeLabel, streakUnit, weekdays, studiedBefore, todayIndex, startBalance, reward, earned } = ONBOARDING_COPY.conclude;

export type OnboardingConcludeDemoProps = { reduceMotion: boolean };

/**
 * Passo 2 do onboarding: duas tarefas de exemplo para o estudante concluir. A primeira conclusão do dia
 * entra na sequência, acende o dia de hoje e rende 1 de poeira estelar (a moeda voa até o saldo); a
 * segunda só marca a tarefa. Desmarcar desfaz o exemplo. Nada aqui grava dados.
 */
export const OnboardingConcludeDemo = ({ reduceMotion }: OnboardingConcludeDemoProps) => {
  const [done, setDone] = useState<readonly boolean[]>(() => tasks.map(() => false));
  const [flight, setFlight] = useState<CoinFlightRequest | null>(null);
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const balanceRef = useRef<ComponentRef<typeof View>>(null);
  const checkRefs = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const flightKey = useRef(0);
  const studiedToday = done.some(Boolean);
  const days = studiedBefore + (studiedToday ? 1 : 0);
  const balance = startBalance + (studiedToday ? reward : 0);

  // Guarda de onde a moeda sai (o círculo tocado) e para onde vai (o saldo), no sistema do quadro.
  const launchCoin = (index: number) => {
    const root = rootRef.current;
    const target = balanceRef.current;
    const source = checkRefs.current[index];
    if (!root?.measureInWindow || !target?.measureInWindow || !source?.measureInWindow) return;
    root.measureInWindow((rootX, rootY) => {
      target.measureInWindow((x, y, width, height) => {
        source.measureInWindow((sx, sy, sw, sh) => {
          if (width === 0) return;
          flightKey.current += 1;
          setFlight({
            key: flightKey.current,
            from: { x: sx - rootX + sw / 2, y: sy - rootY + sh / 2 },
            to: { x: x - rootX + height / 2, y: y - rootY + height / 2 },
            count: reward,
          });
        });
      });
    });
  };

  const toggle = (index: number) => {
    const next = done.map((value, position) => (position === index ? !value : value));
    // A moeda só voa quando este toque é a primeira conclusão do dia.
    if (!studiedToday && next[index]) launchCoin(index);
    // Ao desmarcar tudo, o exemplo volta ao começo, sem moeda sobrando no ar.
    if (!next.some(Boolean)) setFlight(null);
    setDone(next);
  };

  return (
    <View ref={rootRef} collapsable={false} style={styles.root}>
      <View style={styles.weekCard}>
        <View style={styles.weekHeader}>
          {/* Região ativa já montada: a sequência e o ganho do dia são anunciados quando mudam, sem mover o foco (WCAG 4.1.3). */}
          <View
            accessible
            accessibilityRole="text"
            accessibilityLiveRegion="polite"
            accessibilityLabel={studiedToday ? `${days} ${streakUnit}. ${earned.replace("{amount}", String(reward))}` : `${days} ${streakUnit}`}
            style={styles.streak}
          >
            <MaterialSymbol name="local_fire_department" color={cosmicColors.streakFlame} size={theme.size.iconLg} />
            <Text allowFontScaling style={styles.streakText}>
              {days} {streakUnit}
            </Text>
          </View>
          <View ref={balanceRef} collapsable={false}>
            <CoinBalance balance={balance} announceChanges />
          </View>
        </View>
        <View accessible accessibilityRole="text" accessibilityLabel={formatWeekSummary(studiedToday)} style={styles.week}>
          {weekdays.map((label, index) => {
            const lit = index < studiedBefore || (index === todayIndex && studiedToday);
            return (
              <View key={`${label}-${index}`} style={styles.weekDay}>
                <View style={[styles.dot, lit ? styles.dotLit : styles.dotIdle, index === todayIndex && styles.dotToday]}>
                  {lit ? <MaterialSymbol name="check" color={theme.color["on-action"]} size={theme.space.md} /> : null}
                </View>
                <Text allowFontScaling importantForAccessibility="no" accessibilityElementsHidden style={styles.weekLabel}>
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {tasks.map((task, index) => (
        <View key={task.title} style={styles.taskCard}>
          <View ref={(node) => { checkRefs.current[index] = node; }} collapsable={false}>
            <CheckCircle
              checked={done[index]}
              pop
              onToggle={() => toggle(index)}
              accessibilityLabel={completeLabel.replace("{title}", task.title)}
            />
          </View>
          <View style={styles.taskText}>
            <StrikeText text={task.title} struck={done[index]} style={[styles.taskTitle, done[index] && styles.taskTitleDone]} />
            <Text allowFontScaling style={styles.taskDetail}>
              {task.detail}
            </Text>
          </View>
        </View>
      ))}
      {reduceMotion ? null : <CoinFlight request={flight} />}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignSelf: "stretch", gap: theme.space.sm },
  weekCard: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: theme.color["surface-variant"],
  },
  weekHeader: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: theme.space.sm },
  streak: { flexDirection: "row", alignItems: "center", gap: theme.space.sm, flexShrink: 1 },
  streakText: { ...theme.font["card-title"], color: theme.color["on-surface"], flexShrink: 1 },
  week: { flexDirection: "row", justifyContent: "space-between" },
  weekDay: { alignItems: "center", gap: theme.space.sm / 2 },
  dot: { width: DAY_DOT, height: DAY_DOT, borderRadius: DAY_DOT / 2, borderWidth: theme.focus.ringWidth, alignItems: "center", justifyContent: "center" },
  dotLit: { backgroundColor: theme.color.action, borderColor: theme.color.action },
  dotIdle: { backgroundColor: theme.color["surface-variant"], borderColor: theme.color["border-control"] },
  dotToday: { borderColor: cosmicColors.focus },
  weekLabel: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  taskCard: {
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
  taskText: { flex: 1 },
  taskTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  taskTitleDone: { color: theme.color["on-surface-variant"] },
  taskDetail: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
});
