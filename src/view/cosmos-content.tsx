import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Star } from "@/model/entities/star";
import type { CosmosView } from "../viewmodel/useCosmosViewModel";
import { CosmicSky } from "./components/CosmicSky";
import { CosmosGraph } from "./components/CosmosGraph";
import { CosmosStarDetail } from "./components/CosmosStarDetail";
import { CosmosStarList } from "./components/CosmosStarList";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PrimaryButton } from "./components/PrimaryButton";
import { SkeletonCards } from "./components/SkeletonCards";
import { COSMOS_COPY, totalLabel } from "./cosmosCopy";
import { buildCosmosGraph } from "./cosmosGraph";
import { cosmicBorders, cosmicColors, themes } from "./theme/tokens";

const theme = themes.cosmic;

export type CosmosScreenContentProps = {
  status: "loading" | "error" | "ready";
  error: { retryable: boolean } | null;
  stars: readonly Star[];
  view: CosmosView;
  selectedId: string | null;
  reduceMotion?: boolean;
  onRetry: () => void;
  onChangeView: (view: CosmosView) => void;
  onSelect: (id: string | null) => void;
  onClearSelection: () => void;
  onOpenFromList: (id: string) => void;
};

const VIEWS: readonly { id: CosmosView; label: string }[] = [
  { id: "graph", label: COSMOS_COPY.viewGraph },
  { id: "list", label: COSMOS_COPY.viewList },
];

/** Tela Cosmos (F9): constelação das estrelas conquistadas, em grafo ou em lista. */
export const CosmosScreenContent = ({
  status,
  error,
  stars,
  view,
  selectedId,
  reduceMotion = false,
  onRetry,
  onChangeView,
  onSelect,
  onClearSelection,
  onOpenFromList,
}: CosmosScreenContentProps) => {
  const insets = useSafeAreaInsets();
  const graph = useMemo(() => buildCosmosGraph(stars), [stars]);
  const selected = graph.nodes.find((node) => node.id === selectedId) ?? null;
  const ready = status === "ready";
  const hasStars = ready && graph.nodes.length > 0;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <CosmicSky />
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.titles}>
            <Text accessibilityRole="header" allowFontScaling style={styles.title}>{COSMOS_COPY.title}</Text>
            <Text allowFontScaling style={styles.subtitle}>{COSMOS_COPY.subtitle}</Text>
          </View>
          {ready ? (
            <View accessible accessibilityLabel={totalLabel(graph.nodes.length)} style={styles.total}>
              <MaterialSymbol name="star" filled color={cosmicColors.focus} size={theme.space.md} />
              <Text allowFontScaling style={styles.totalLabel}>{totalLabel(graph.nodes.length)}</Text>
            </View>
          ) : null}
        </View>

        {hasStars ? (
          <View accessibilityRole="radiogroup" accessibilityLabel={COSMOS_COPY.viewLabel} style={styles.segments}>
            {VIEWS.map((option) => {
              const checked = option.id === view;
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="radio"
                  accessibilityLabel={option.label}
                  accessibilityState={{ checked }}
                  onPress={() => onChangeView(option.id)}
                  style={({ pressed }) => [styles.segment, checked && styles.segmentChecked, pressed && styles.pressed]}
                >
                  <Text allowFontScaling style={[styles.segmentLabel, checked && styles.segmentLabelChecked]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {status === "loading" ? <SkeletonCards count={2} accessibilityLabel={COSMOS_COPY.loading} /> : null}

        {status === "error" && error ? (
          <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.message}>
            <View style={styles.messageHeader}>
              <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
              <Text allowFontScaling style={styles.messageText}>
                {error.retryable ? COSMOS_COPY.error : COSMOS_COPY.errorSchema}
              </Text>
            </View>
            {error.retryable ? <PrimaryButton theme={theme} label={COSMOS_COPY.retry} onPress={onRetry} /> : null}
          </View>
        ) : null}

        {ready && !hasStars ? (
          <View style={styles.message}>
            <Text allowFontScaling style={styles.messageTitle}>{COSMOS_COPY.empty}</Text>
            <Text allowFontScaling style={styles.messageText}>{COSMOS_COPY.emptyHint}</Text>
          </View>
        ) : null}

        {hasStars && view === "graph" ? (
          <View style={styles.stage}>
            <CosmosGraph graph={graph} selectedId={selectedId} reduceMotion={reduceMotion} onSelect={onSelect} />
            {selected ? <CosmosStarDetail node={selected} onClose={onClearSelection} /> : null}
          </View>
        ) : null}

        {hasStars && view === "list" ? (
          <ScrollView style={styles.stage} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
            <CosmosStarList nodes={graph.nodes} onOpen={onOpenFromList} />
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  content: { flex: 1, gap: theme.space.md, paddingTop: theme.space.lg + theme.space.sm, paddingHorizontal: theme.space.md, paddingBottom: theme.space.md },
  header: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: theme.space.md - theme.space.sm / 2 },
  titles: { flex: 1, gap: theme.space.sm / 2 },
  title: { ...theme.font.title, color: theme.color["on-surface"] },
  subtitle: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  total: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm - 2,
    paddingVertical: theme.space.sm / 2,
    paddingHorizontal: theme.space.md - theme.space.sm / 2,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: cosmicColors.track,
  },
  totalLabel: { ...theme.font["body-sm"], fontWeight: "600", color: theme.color["on-surface"] },
  segments: { flexDirection: "row", gap: theme.space.sm },
  segment: {
    flex: 1,
    minHeight: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    borderWidth: theme.focus.ringWidth,
    borderColor: cosmicColors.action,
    backgroundColor: theme.color.surface,
  },
  segmentChecked: { backgroundColor: cosmicColors.action },
  segmentLabel: { ...theme.font.label, color: theme.color["on-surface"] },
  segmentLabelChecked: { fontWeight: "700" },
  pressed: { opacity: theme.feedback.pressedOpacity },
  stage: { flex: 1 },
  listContent: { paddingBottom: theme.space.md },
  message: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: theme.color["surface-variant"],
  },
  messageHeader: { flexDirection: "row", alignItems: "center", gap: theme.space.md - theme.space.sm / 2 },
  messageTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  messageText: { ...theme.font["body-sm"], flexShrink: 1, color: theme.color["on-surface-variant"] },
});
