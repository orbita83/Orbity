import { StyleSheet, Text, View } from "react-native";
import { GradientSurface } from "./GradientSurface";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";
import { cosmicBorders, cosmicColors, cosmicGradients, themes, type OrbityTheme } from "../theme/tokens";
import { useLargeText } from "../theme/useLargeText";

export type ProfileMetrics = {
  readonly streakDays: number;
  readonly achievementsCount: number;
  /** Tamanho do catálogo: a conquista aparece como "5/17". */
  readonly achievementsTotal: number;
  /** Minutos focados: abaixo de uma hora aparecem em minutos, depois em horas inteiras (#540). */
  readonly studyMinutes: number;
  readonly litStars: number;
};

export type ProfileMetricsCardProps = {
  readonly metrics: ProfileMetrics | null;
  readonly loading: boolean;
  readonly theme?: OrbityTheme;
};

type MetricDefinition = {
  readonly key: "streak" | "achievements" | "study" | "stars";
  readonly icon: MaterialSymbolName;
  /**
   * Dourado para o que o estudante acendeu (sequência e estrelas), lilás para o resto, como no Início.
   * Com 0, o dourado fica apagado em `inactive`, como a chama da sequência do Início.
   */
  readonly gold: boolean;
  readonly one: string;
  readonly other: string;
};

// A unidade acompanha o número, no singular ou no plural.
const METRICS: readonly MetricDefinition[] = [
  { key: "streak", icon: "local_fire_department", gold: true, one: "dia de sequência", other: "dias de sequência" },
  { key: "achievements", icon: "emoji_events", gold: false, one: "conquista", other: "conquistas" },
  { key: "study", icon: "schedule", gold: false, one: "hora de estudo", other: "horas de estudo" },
  { key: "stars", icon: "star", gold: true, one: "estrela acesa", other: "estrelas acesas" },
];

const MINUTES_PER_HOUR = 60;
/** Abaixo de uma hora, o tempo de estudo aparece em minutos: o esforço não some num "0 horas" (#540). */
const STUDY_MINUTES_UNIT = { one: "minuto de estudo", other: "minutos de estudo" } as const;

const EMPTY_MESSAGE = "Sua jornada pode começar no seu ritmo. Cada momento de estudo conta.";

const format = (value: number) => value.toLocaleString("pt-BR");

const valueOf = (metrics: ProfileMetrics, key: MetricDefinition["key"]): number => {
  switch (key) {
    case "streak":
      return metrics.streakDays;
    case "achievements":
      return metrics.achievementsCount;
    case "study":
      return metrics.studyMinutes < MINUTES_PER_HOUR
        ? metrics.studyMinutes
        : Math.floor(metrics.studyMinutes / MINUTES_PER_HOUR);
    case "stars":
      return metrics.litStars;
  }
};

/**
 * Seção "Sua jornada" do Perfil (#379): grade 2 × 2 com sequência, conquistas ("X/N"), tempo de estudo e estrelas
 * acesas, e a mensagem acolhedora quando tudo é zero. O número quebra linha em vez de encolher (#418).
 */
export const ProfileMetricsCard = ({ metrics, loading, theme = themes.cosmic }: ProfileMetricsCardProps) => {
  const styles = createStyles(theme);
  // Com a fonte grande, um quadro por linha: a unidade ("conquistas") cabe sem partir a palavra.
  const tileStyle = [styles.tile, useLargeText() && styles.tileFull];

  if (loading) {
    return (
      <View
        style={styles.section}
        accessible
        accessibilityLabel="Carregando métricas do perfil"
        accessibilityState={{ busy: true }}
      >
        <View style={styles.titleSkeleton} />
        <View style={styles.grid} importantForAccessibility="no-hide-descendants" aria-hidden>
          {METRICS.map((metric) => (
            <View key={metric.key} style={tileStyle}>
              <View style={styles.iconSkeleton} />
              <View style={styles.valueSkeleton} />
              <View style={styles.labelSkeleton} />
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <Text allowFontScaling accessibilityRole="header" style={styles.title}>
        Sua jornada
      </Text>
      {metrics ? (
        <>
          <View style={styles.grid}>
            {METRICS.map((metric) => {
              const value = valueOf(metrics, metric.key);
              const units =
                metric.key === "study" && metrics.studyMinutes < MINUTES_PER_HOUR ? STUDY_MINUTES_UNIT : metric;
              const unit = value === 1 ? units.one : units.other;
              const ofTotal = metric.key === "achievements" ? metrics.achievementsTotal : null;
              const spoken = ofTotal === null ? `${format(value)} ${unit}` : `${format(value)} de ${format(ofTotal)} ${metric.other}`;
              return (
                <View key={metric.key} style={tileStyle} accessible accessibilityLabel={spoken}>
                  <GradientSurface from={cosmicGradients.card[0]} to={cosmicGradients.card[1]} />
                  <View style={styles.valueRow}>
                    <MaterialSymbol
                      name={metric.icon}
                      filled
                      color={metric.gold ? (value > 0 ? cosmicColors.streakFlame : cosmicColors.inactive) : theme.color.focus}
                      size={theme.navbar.iconSize}
                    />
                    <Text allowFontScaling style={styles.value}>
                      {format(value)}
                      {ofTotal === null ? null : <Text style={styles.valueTotal}>/{format(ofTotal)}</Text>}
                    </Text>
                  </View>
                  <Text allowFontScaling style={styles.label}>
                    {ofTotal === null ? unit : metric.other}
                  </Text>
                </View>
              );
            })}
          </View>
          {METRICS.every((metric) => valueOf(metrics, metric.key) === 0) ? (
            <Text allowFontScaling style={styles.emptyMessage}>
              {EMPTY_MESSAGE}
            </Text>
          ) : null}
        </>
      ) : (
        <Text allowFontScaling style={styles.emptyMessage}>
          Métricas indisponíveis no momento.
        </Text>
      )}
    </View>
  );
};

const createStyles = (theme: OrbityTheme) =>
  StyleSheet.create({
    section: { gap: theme.space.sm },
    title: { ...theme.font["card-title"], color: theme.color["on-surface"] },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
    // Duas colunas: cada quadro ocupa metade da linha menos metade do espaço entre eles.
    tile: {
      flexGrow: 1,
      flexBasis: "40%",
      minWidth: 0,
      gap: theme.primitive["space-4"],
      padding: theme.space.md,
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.widthThin,
      borderColor: cosmicBorders.card,
      backgroundColor: cosmicColors.card,
      overflow: "hidden",
    },
    tileFull: { flexBasis: "100%" },
    iconSkeleton: {
      width: theme.navbar.iconSize,
      height: theme.navbar.iconSize,
      borderRadius: theme.radius.md,
      backgroundColor: theme.color["action-subtle"],
    },
    valueSkeleton: {
      width: "50%",
      height: theme.font.title.lineHeight,
      borderRadius: theme.radius.md,
      backgroundColor: theme.color["action-subtle"],
    },
    labelSkeleton: {
      width: "80%",
      height: theme.font["body-sm"].lineHeight,
      borderRadius: theme.radius.md,
      backgroundColor: theme.color["action-subtle"],
    },
    titleSkeleton: {
      width: "40%",
      height: theme.font["card-title"].lineHeight,
      borderRadius: theme.radius.md,
      backgroundColor: theme.color["action-subtle"],
    },
    valueRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.sm },
    value: { ...theme.font.title, color: theme.color["on-surface"], flexShrink: 1 },
    valueTotal: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
    label: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
    emptyMessage: {
      ...theme.font["body-sm"],
      color: theme.color["on-surface"],
      paddingVertical: theme.space.sm,
      paddingHorizontal: theme.space.md,
      borderRadius: theme.radius.md,
      borderWidth: theme.border.widthThin,
      borderColor: cosmicBorders.sheet,
      backgroundColor: cosmicColors.sheet,
      overflow: "hidden",
    },
  });
