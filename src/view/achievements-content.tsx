import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { LocalDate } from "@/model/entities/localDate";
import type { AchievementsActions, AchievementsState } from "@/viewmodel/useAchievementsViewModel";
import { ACHIEVEMENTS_COPY, formatAchievementsCopy } from "./achievementsCopy";
import { AchievementDetailDialog } from "./components/AchievementDetailDialog";
import { AchievementListItem } from "./components/AchievementListItem";
import { CosmicSky } from "./components/CosmicSky";
import { EmptyOrbitState } from "./components/EmptyOrbitState";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PrimaryButton } from "./components/PrimaryButton";
import { ScreenHeader } from "./components/ScreenHeader";
import { SkeletonCards } from "./components/SkeletonCards";
import { cosmicBorders, cosmicColors, themes } from "./theme/tokens";

const theme = themes.cosmic;

export type AchievementsScreenContentProps = AchievementsState &
  Omit<AchievementsActions, "handleReturnToProfile"> & {
    onReturn: () => void;
  };

const pad = (value: number) => String(value).padStart(2, "0");

/** Data local no formato dd/mm/aaaa. */
export const formatUnlockedDate = (date: LocalDate): string => `${pad(date.day)}/${pad(date.month)}/${date.year}`;

/**
 * Tela Conquistas (UC-0013, FL-0013, 05-padroes.md F3; protótipo "Conquistas"): busca, lista com o
 * estado e o progresso de cada conquista e o aviso das secretas que faltam descobrir. Tocar numa
 * conquista abre o detalhe em modal (#333); ao fechar, o foco volta à conquista de origem.
 */
export const AchievementsScreenContent = ({
  loading,
  errorKey,
  items,
  secretsLeft,
  query,
  highlightId,
  selected,
  setQuery,
  openDetail,
  closeDetail,
  reload,
  onReturn,
}: AchievementsScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const [searchFocused, setSearchFocused] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const positions = useRef(new Map<string, number>());
  const itemRefs = useRef(new Map<string, View>());
  const lastOpened = useRef<string | null>(null);
  const searching = query.trim() !== "";
  const firstLoad = loading && items.length === 0;

  // Ao chegar pelo toast, rola até a conquista em destaque.
  useEffect(() => {
    if (!highlightId || loading) return;
    const y = positions.current.get(highlightId);
    if (y !== undefined) scrollRef.current?.scrollTo({ y, animated: false });
  }, [highlightId, loading, items]);

  // modal.md: ao fechar, o foco do leitor de tela volta à conquista que abriu o detalhe. O pedido só sai
  // depois que o Modal deixa de estar visível e termina o esmaecimento, para o TalkBack não descartá-lo.
  useEffect(() => {
    if (selected) {
      lastOpened.current = selected.definition.id;
      return undefined;
    }
    const originId = lastOpened.current;
    // Sem zerar a origem aqui: no modo estrito o efeito roda duas vezes, e a próxima abertura a sobrescreve.
    if (!originId) return undefined;
    const timer = setTimeout(() => {
      const origin = itemRefs.current.get(originId);
      if (origin) AccessibilityInfo.sendAccessibilityEvent(origin, "focus");
    }, theme.motion.durationMedium);
    return () => clearTimeout(timer);
  }, [selected]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <CosmicSky />
      <ScreenHeader
        title={ACHIEVEMENTS_COPY.title}
        backLabel={ACHIEVEMENTS_COPY.backLabel}
        onBack={onReturn}
        insetLeft={insets.left}
        insetRight={insets.right}
      />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: insets.bottom + theme.space.lg,
            paddingLeft: theme.space.md + insets.left,
            paddingRight: theme.space.md + insets.right,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text allowFontScaling style={styles.subtitle}>
          {ACHIEVEMENTS_COPY.subtitle}
        </Text>

        <View accessibilityRole="search" style={[styles.search, searchFocused && styles.searchFocused]}>
          <MaterialSymbol name="search" color={cosmicColors.inactive} size={theme.navbar.iconSize} />
          <TextInput
            accessibilityLabel={ACHIEVEMENTS_COPY.search}
            allowFontScaling
            value={query}
            onChangeText={setQuery}
            placeholder={ACHIEVEMENTS_COPY.search}
            placeholderTextColor={cosmicColors.inactive}
            returnKeyType="search"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            style={styles.searchInput}
          />
        </View>

        {errorKey ? (
          <View style={styles.errorCard}>
            <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorHeader}>
              <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
              <Text allowFontScaling style={styles.errorText}>
                {ACHIEVEMENTS_COPY[errorKey]}
              </Text>
            </View>
            {errorKey === "error.persistence" ? (
              <PrimaryButton theme={theme} label={ACHIEVEMENTS_COPY["error.retry"]} onPress={() => void reload()} />
            ) : null}
          </View>
        ) : null}

        {firstLoad ? <SkeletonCards accessibilityLabel={ACHIEVEMENTS_COPY.loading} /> : null}

        <View style={styles.list}>
          {items.map((item) => (
            <View
              key={item.definition.id}
              onLayout={(event) => positions.current.set(item.definition.id, event.nativeEvent.layout.y)}
            >
              <AchievementListItem
                ref={(node) => {
                  if (node) itemRefs.current.set(item.definition.id, node);
                  else itemRefs.current.delete(item.definition.id);
                }}
                item={item}
                unlockedOn={item.unlockedDate ? formatUnlockedDate(item.unlockedDate) : null}
                highlighted={item.definition.id === highlightId}
                onPress={() => openDetail(item.definition.id)}
              />
            </View>
          ))}

          {!firstLoad && searching && items.length === 0 ? (
            <EmptyOrbitState title={ACHIEVEMENTS_COPY["noResults.title"]} message={ACHIEVEMENTS_COPY["noResults.message"]} />
          ) : null}

          {!firstLoad && !searching && secretsLeft > 0 ? (
            <View accessible style={styles.secrets}>
              <MaterialSymbol name="auto_awesome" color={cosmicColors.achievementPendingIcon} size={theme.navbar.iconSize} />
              <Text allowFontScaling style={styles.secretsText}>
                {secretsLeft === 1
                  ? ACHIEVEMENTS_COPY["secretsLeft.one"]
                  : formatAchievementsCopy("secretsLeft.other", { count: secretsLeft })}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <AchievementDetailDialog
        item={selected}
        unlockedOn={selected?.unlockedDate ? formatUnlockedDate(selected.unlockedDate) : null}
        onClose={closeDetail}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  scroll: { flex: 1 },
  content: { gap: theme.space.md, paddingTop: theme.space.sm },
  subtitle: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  search: {
    minHeight: theme.target.minSize,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: theme.navbar.bg,
  },
  searchFocused: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.focus },
  searchInput: {
    ...theme.font.body,
    flex: 1,
    minWidth: 0,
    minHeight: theme.target.minSize,
    color: theme.color["on-surface"],
  },
  list: { gap: theme.space.sm },
  secrets: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderStyle: "dashed",
    borderColor: cosmicColors.achievementPendingBorder,
  },
  secretsText: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"], flex: 1 },
  errorCard: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-subtle"],
    backgroundColor: theme.color["surface-variant"],
  },
  errorHeader: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  errorText: { ...theme.font.body, color: theme.color["on-surface"], flex: 1 },
});
