import { StyleSheet, View } from "react-native";
import { cosmicColors, cosmicGradients, themes } from "../theme/tokens";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";

const theme = themes.cosmic;

export type AchievementBadgeProps = {
  icon: MaterialSymbolName;
  unlocked: boolean;
  /** Lado da caixa em dp: `achievement.size` (painel), `achievement.list-size` (lista) ou `achievement.medal-size`. */
  size?: number;
};

/**
 * Caixa arredondada da conquista (cartao-conquista.md). Desbloqueada: preenchimento e contorno de
 * destaque com o símbolo em `color.focus`. Bloqueada: contorno pendente, símbolo apagado e selo de
 * cadeado, para o estado não depender só da cor. É decorativa: o nome acessível fica em quem a usa.
 */
export const AchievementBadge = ({ icon, unlocked, size = theme.achievement.size }: AchievementBadgeProps) => {
  const large = size > theme.achievement.size;
  const iconSize = large ? theme.size.iconLg * 2 : theme.navbar.iconSize;

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.box,
        { width: size, height: size, borderRadius: large ? theme.radius.xl : theme.achievement.radius },
        unlocked ? styles.unlocked : styles.locked,
      ]}
    >
      <MaterialSymbol
        name={icon}
        filled={unlocked}
        color={unlocked ? cosmicColors.focus : cosmicColors.achievementPendingIcon}
        size={iconSize}
      />
      {unlocked ? null : (
        <View style={styles.lockBubble}>
          <MaterialSymbol name="lock" filled color={cosmicColors.achievementPendingIcon} size={theme.space.md} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center" },
  unlocked: {
    borderWidth: theme.focus.ringWidth,
    borderColor: theme.achievement.unlockedBorder,
    backgroundColor: theme.achievement.unlockedBg,
  },
  locked: {
    borderWidth: theme.border.widthThin,
    borderColor: cosmicColors.achievementPendingBorder,
    backgroundColor: cosmicGradients.card[1],
  },
  lockBubble: {
    position: "absolute",
    bottom: -theme.primitive["space-4"],
    width: theme.space.lg,
    height: theme.space.lg,
    borderRadius: theme.space.lg / 2,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicColors.achievementPendingBorder,
    backgroundColor: cosmicColors.card,
    alignItems: "center",
    justifyContent: "center",
  },
});
