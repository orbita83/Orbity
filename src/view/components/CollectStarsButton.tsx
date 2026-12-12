import { StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import { ACHIEVEMENTS_COPY, formatAchievementsCopy, formatCollected } from "../achievementsCopy";
import { formatStardust } from "../stardustCopy";
import { themes } from "../theme/tokens";
import { CoinIcon } from "./CoinIcon";
import { PrimaryButton } from "./PrimaryButton";

const theme = themes.cosmic;

export type CollectStarsButtonProps = {
  /** Poeira estelar que falta coletar. */
  pending: number;
  /** Poeira estelar já coletada (mostra "N de poeira estelar coletada" quando não falta nada). */
  collected: number;
  /** Título da conquista, para o rótulo acessível ("Coletar 2 de poeira estelar de Ritmo de estudo"). */
  title: string;
  busy?: boolean;
  /** Outra coleta em andamento: o botão fica desabilitado sem se mostrar ocupado. */
  disabled?: boolean;
  /** Atraso do reflexo laminado, para botões vizinhos não brilharem juntos (ms). */
  shineDelay?: number;
  onCollect: (event?: GestureResponderEvent) => void;
};

/**
 * Botão Coletar das conquistas (ODS 1.4): ação principal com a moeda e o reflexo laminado. Depois de
 * coletar, vira o texto "N de poeira estelar coletada" com a moeda esmaecida.
 */
export const CollectStarsButton = ({
  pending,
  collected,
  title,
  busy = false,
  disabled = false,
  shineDelay = 0,
  onCollect,
}: CollectStarsButtonProps) => {
  if (pending <= 0) {
    if (collected <= 0) return null;
    return (
      <View accessible accessibilityRole="text" style={styles.collected}>
        <CoinIcon size="text" collected />
        <Text allowFontScaling style={styles.collectedLabel}>
          {formatCollected(collected)}
        </Text>
      </View>
    );
  }
  const amount = formatStardust(pending);
  return (
    <PrimaryButton
      theme={theme}
      label={formatAchievementsCopy("collect", { amount })}
      accessibilityLabel={formatAchievementsCopy("collect.a11y", { amount, title })}
      icon={<CoinIcon size="button" />}
      busy={busy}
      disabled={busy || disabled}
      shine
      shineDelay={shineDelay}
      onPress={onCollect}
    />
  );
};

/** Rótulo curto do botão Coletar tudo, exportado para a tela montar o aviso do topo. */
export const COLLECT_ALL_LABEL = ACHIEVEMENTS_COPY["collect.all"];

const styles = StyleSheet.create({
  collected: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
  },
  collectedLabel: { ...theme.font.label, color: theme.color["on-surface-variant"], flexShrink: 1 },
});
