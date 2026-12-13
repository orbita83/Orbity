import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { AchievementProgress } from "@/model/entities/achievement";
import {
  ACHIEVEMENTS_COPY,
  ACHIEVEMENT_ICON_SYMBOLS,
  formatAchievementProgress,
  formatAchievementRemaining,
  formatAchievementsCopy,
} from "../achievementsCopy";
import { formatStardust } from "../stardustCopy";
import { cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { AchievementBadge } from "./AchievementBadge";
import { CoinIcon } from "./CoinIcon";
import { CollectStarsButton } from "./CollectStarsButton";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;
const DIALOG_MAX_WIDTH = theme.size.dialogIcon * 5;

export type AchievementDetailDialogProps = {
  /** Conquista aberta; `null` fecha o diálogo. */
  item: AchievementProgress | null;
  /** Data de desbloqueio já formatada (dd/mm/aaaa). */
  unlockedOn: string | null;
  /** Fecha pelo ✕, pelo voltar do Android ou pelo toque no véu. */
  onClose: () => void;
  /** Estrelas que faltam coletar desta conquista (ODS 1.4). */
  pending?: number;
  collecting?: boolean;
  /** Alguma coleta em andamento: o botão Coletar fica desabilitado. */
  collectDisabled?: boolean;
  /** Coleta as estrelas pelo próprio detalhe. */
  onCollect?: () => void;
};

/**
 * Variante "Detalhe" do Modal do ODS (modal.md; protótipo 1.4 "Ver conquista", issue #333). Mostra a
 * medalha de 120 dp, o nome e o critério. Desbloqueada: "Conquista concluída", a data e o botão
 * Coletar (ou as estrelas já coletadas). Ainda não alcançada: a medalha pendente, o progresso "x de y"
 * em texto e barra, quanto falta e quanto a conquista vale, sempre em tom de convite (01-principios.md).
 * O botão Compartilhar entra na #219.
 */
export const AchievementDetailDialog = ({
  item,
  unlockedOn,
  onClose,
  pending = 0,
  collecting = false,
  collectDisabled = false,
  onCollect,
}: AchievementDetailDialogProps) => {
  const reduceMotion = useReduceMotion();
  const definition = item?.definition;

  return (
    <Modal
      visible={item !== null}
      transparent
      animationType={reduceMotion ? "none" : "fade"}
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.scrim}>
        <ScrollView
          style={styles.scrimScroll}
          contentContainerStyle={styles.scrimContainer}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* O véu é a área que recebe o toque fora e fecha; o leitor de tela e o teclado usam o ✕ (véu e cartão fora do Tab). */}
          <Pressable
            testID="achievement-detail-scrim"
            accessible={false}
            importantForAccessibility="no"
            tabIndex={-1}
            onPress={onClose}
            style={styles.scrimContent}
          >
          {item && definition ? (
            // Toques dentro do cartão param aqui (ação vazia) e não chegam ao véu.
            <Pressable
              accessible={false}
              accessibilityViewIsModal
              aria-modal
              tabIndex={-1}
              onPress={() => undefined}
              style={styles.surface}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={ACHIEVEMENTS_COPY["detail.close"]}
                onPress={onClose}
                style={({ pressed }) => [
                  styles.close,
                  pressed && styles.pressed,
                  pressed && !reduceMotion && styles.pressedScale,
                ]}
              >
                <MaterialSymbol name="close" color={theme.color["on-surface"]} size={theme.navbar.iconSize} />
              </Pressable>

              <View style={styles.medal}>
                <AchievementBadge
                  icon={ACHIEVEMENT_ICON_SYMBOLS[definition.icon]}
                  unlocked={item.unlocked}
                  size={theme.achievement.medalSize}
                />
              </View>

              <View style={styles.texts}>
                <Text accessibilityRole="header" allowFontScaling style={styles.title}>
                  {definition.title}
                </Text>
                {definition.hidden ? (
                  <View style={styles.tag}>
                    <Text allowFontScaling style={styles.tagLabel}>
                      {ACHIEVEMENTS_COPY.secret}
                    </Text>
                  </View>
                ) : null}
                <Text allowFontScaling style={styles.criterion}>
                  {definition.criterion}
                </Text>
              </View>

              {item.unlocked ? (
                <>
                  <View accessible style={styles.statusBox}>
                    <MaterialSymbol name="check_circle" filled color={cosmicColors.focus} size={theme.size.iconLg} />
                    <View style={styles.statusText}>
                      <Text allowFontScaling style={styles.statusTitle}>
                        {ACHIEVEMENTS_COPY["detail.unlocked"]}
                      </Text>
                      <Text allowFontScaling style={styles.statusMeta}>
                        {formatAchievementsCopy("unlockedOn", { date: unlockedOn ?? "" })}
                      </Text>
                    </View>
                  </View>
                  {onCollect ? (
                    <CollectStarsButton
                      pending={pending}
                      collected={item.collected}
                      title={definition.title}
                      busy={collecting}
                      disabled={collectDisabled}
                      onCollect={onCollect}
                    />
                  ) : null}
                </>
              ) : (
                <ProgressBox item={item} />
              )}
            </Pressable>
          ) : null}
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
};

const ProgressBox = ({ item }: { item: AchievementProgress }) => {
  const { definition, current } = item;
  const progress = formatAchievementProgress(definition.metric, current, definition.target);
  const ratio = definition.target > 0 ? Math.min(current / definition.target, 1) : 0;

  return (
    <View accessible style={styles.statusBox}>
      <View style={styles.statusText}>
        <Text allowFontScaling style={styles.statusTitle}>
          {formatAchievementsCopy("detail.progressLabel", { progress })}
        </Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(ratio * 100)}%` }]} />
        </View>
        <Text allowFontScaling style={styles.statusMeta}>
          {formatAchievementRemaining(definition.metric, current, definition.target)}
        </Text>
        <View style={styles.reward}>
          <CoinIcon size="badge" />
          <Text allowFontScaling style={styles.statusMeta}>
            {formatAchievementsCopy("worth", { amount: formatStardust(definition.reward) })}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: theme.color.scrim },
  scrimScroll: { flex: 1 },
  scrimContainer: { flexGrow: 1 },
  scrimContent: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: theme.space.lg },
  surface: {
    width: "100%",
    maxWidth: DIALOG_MAX_WIDTH,
    gap: theme.space.md,
    padding: theme.space.lg,
    paddingTop: theme.space.sm,
    borderRadius: theme.sheet.radius,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
    boxShadow: theme.shadow.modal,
  },
  close: {
    alignSelf: "flex-end",
    width: theme.target.minSize,
    height: theme.target.minSize,
    marginRight: -theme.space.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
  },
  medal: { alignSelf: "center" },
  texts: { alignItems: "center", gap: theme.space.sm },
  title: { ...theme.font.title, color: theme.color["on-surface"], textAlign: "center" },
  tag: {
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.achievement.unlockedBg,
  },
  tagLabel: { ...theme.font.caption, color: cosmicColors.focus },
  criterion: { ...theme.font.body, color: theme.color["on-surface-variant"], textAlign: "center" },
  statusBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingVertical: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.navbar.bg,
  },
  statusText: { flex: 1, minWidth: 0, gap: theme.primitive["space-4"] },
  statusTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  statusMeta: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"], flexShrink: 1 },
  reward: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  track: {
    height: theme.achievement.progressHeight,
    borderRadius: theme.achievement.progressHeight / 2,
    backgroundColor: theme.progress.track,
    overflow: "hidden",
  },
  fill: {
    height: theme.achievement.progressHeight,
    borderRadius: theme.achievement.progressHeight / 2,
    backgroundColor: theme.progress.fill,
  },
  pressed: { opacity: theme.motion.opacityPressed },
  pressedScale: { transform: [{ scale: theme.motion.scalePressed }] },
});
