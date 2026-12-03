import { useEffect, useRef, useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import {
  type CosmosActions,
  type CosmosState,
} from "../viewmodel/useCosmosViewModel";
import { ConstellationMap } from "./components/ConstellationMap";
import { FocusWorldPlanet } from "./components/FocusWorldPlanet";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PrimaryButton } from "./components/PrimaryButton";
import { SkyMap } from "./components/SkyMap";
import { COSMOS_COPY, cosmosA11y } from "./cosmosCopy";
import { GradientSurface } from "./components/GradientSurface";
import { planetImages } from "./planetImages";
import { cosmicBorders, cosmicColors as colors, cosmicGradients, themes } from "./theme/tokens";
import { useReduceMotion } from "./theme/useReduceMotion";

const theme = themes.cosmic;
const IGNITION_TIMEOUT_MS = 800;
const PREVIEW_MAX_SIZE = theme.size.dialogIcon * 4;

export const formatStarBalanceLabel = (balance: number): string =>
  balance === 1 ? "1 estrela disponível" : `${balance} estrelas disponíveis`;

export const CosmosContent = ({
  constellations,
  worlds,
  snapshot,
  message,
  busy,
  actions,
  visible,
}: CosmosState & { actions: CosmosActions }) => {
  const [index, setIndex] = useState(0);
  const [selectedId, selectStar] = useState<string | null>(null);
  const [skyOpen, setSkyOpen] = useState(false);
  const [ignitingStarId, setIgnitingStarId] = useState<string | null>(null);
  const ignitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const reduceMotion = useReduceMotion();
  const [previewWidth, setPreviewWidth] = useState(theme.size.dialogIcon * 3);
  const group = constellations[index];
  const world = worlds.find((item) => item.id === group.worldId)!;
  const lit = snapshot?.lit ?? [];
  const count = group.stars.filter((star) => lit.includes(star.id)).length;
  const selected = group.stars.find((star) => star.id === selectedId);
  const complete = count === group.stars.length;
  const canBuy =
    selected &&
    snapshot &&
    !lit.includes(selected.id) &&
    snapshot.balance >= selected.cost;

  const clearIgnitionTimer = () => {
    if (ignitionTimer.current) {
      clearTimeout(ignitionTimer.current);
      ignitionTimer.current = null;
    }
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearIgnitionTimer();
    };
  }, []);

  useEffect(() => {
    return () => {
      clearIgnitionTimer();
      if (mounted.current) {
        setIgnitingStarId(null);
      }
    };
  }, [group.id, visible, reduceMotion]);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={StyleSheet.absoluteFill}
      >
        <Svg width="100%" height="100%" viewBox="0 0 100 200" preserveAspectRatio="none">
          {Array.from({ length: 72 }, (_, i) => (
            <Circle
              key={i}
              cx={(i * 37 + 5) % 101}
              cy={(i * i * 17 + 11) % 199}
              r={i % 5 === 0 ? 0.32 : 0.16}
              fill={colors.muted}
            />
          ))}
        </Svg>
      </View>
      <View style={styles.header}>
        <Text accessibilityRole="header" allowFontScaling style={styles.title}>
          Cosmos
        </Text>
        <View style={styles.headerActions}>
          {snapshot ? (
            <View
              accessible
              accessibilityLabel={formatStarBalanceLabel(snapshot.balance)}
              style={styles.balancePill}
            >
              <MaterialSymbol
                name="star"
                filled
                color={colors.streakFlame}
                size={theme.space.md}
              />
              <Text allowFontScaling style={styles.balanceValue}>
                {snapshot.balance}
              </Text>
            </View>
          ) : (
            <Text allowFontScaling style={styles.caption}>
              Carregando saldo…
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={COSMOS_COPY.skyOpen}
            accessibilityState={{ disabled: !snapshot }}
            disabled={!snapshot}
            onPress={() => setSkyOpen(true)}
            style={({ pressed }) => [styles.skyButton, !snapshot && styles.disabled, pressed && styles.pressed]}
          >
            <MaterialSymbol name="auto_awesome" color={colors.streakFlame} size={theme.navbar.iconSize} />
          </Pressable>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.tabs}>
          {constellations.map((item, i) => (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: index === i }}
              onPress={() => {
                clearIgnitionTimer();
                setIgnitingStarId(null);
                setIndex(i);
                selectStar(null);
              }}
              accessibilityLabel={
                item.name +
                ", " +
                worlds.find((candidate) => candidate.id === item.worldId)?.name
              }
              style={({ pressed }) => [
                styles.option,
                styles.planetTab,
                index === i && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              <Image
                accessible={false}
                source={planetImages[item.worldId]}
                resizeMode="contain"
                style={styles.thumbnail}
              />
              <Text style={[styles.body, styles.tabLabel]}>{item.name}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.card}>
          <View style={styles.goalRow}>
            <Text accessibilityRole="header" style={[styles.title, styles.goalTitle]}>
              {group.name}
            </Text>
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={cosmosA11y.progress(count, group.stars.length, world.name)}
              accessibilityValue={{ min: 0, max: group.stars.length, now: count }}
              style={styles.goal}
            >
              <View style={styles.progressTrack}>
                {count > 0 ? (
                  <View style={[styles.progressFill, { width: `${(count / group.stars.length) * 100}%` }]}>
                    <GradientSurface from={cosmicGradients.progress[0]} to={cosmicGradients.progress[1]} horizontal />
                  </View>
                ) : null}
              </View>
              <MaterialSymbol name="star" filled color={colors.streakFlame} size={theme.space.md} />
              <Text allowFontScaling style={styles.goalValue}>
                {count}/{group.stars.length}
              </Text>
            </View>
          </View>
          <ConstellationMap
            constellation={group}
            lit={lit}
            selectedId={selectedId}
            ignitingStarId={ignitingStarId}
            reduceMotion={reduceMotion}
            active={visible}
            onSelectStar={selectStar}
          />
          {!selected && !complete && (
            <View style={styles.hintRow}>
              <MaterialSymbol name="auto_awesome" color={colors.muted} size={theme.space.md} />
              <Text allowFontScaling style={styles.caption}>{COSMOS_COPY.hint}</Text>
            </View>
          )}
          <View style={styles.chips}>
            {group.stars.map((star) => {
              const isLit = lit.includes(star.id);
              return (
                <Pressable
                  key={star.id}
                  accessibilityRole="button"
                  accessibilityLabel={cosmosA11y.star(star.name, isLit, star.cost)}
                  accessibilityState={{ selected: selectedId === star.id }}
                  style={({ pressed }) => [
                    styles.option,
                    styles.chip,
                    selectedId === star.id && styles.selected,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => selectStar(star.id)}
                >
                  <MaterialSymbol
                    name="star"
                    filled={isLit}
                    color={isLit ? colors.streakFlame : colors.muted}
                    size={theme.space.md}
                  />
                  <Text
                    allowFontScaling
                    style={[styles.body, selectedId === star.id && styles.selectedLabel]}
                  >
                    {isLit ? star.name : star.cost}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {selected && (
            <View style={styles.actionBar}>
              <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
                {selected.name}
              </Text>
              {lit.includes(selected.id) ? (
                <Text allowFontScaling style={styles.body}>{selected.reflection}</Text>
              ) : (
                <PrimaryButton
                  theme={theme}
                  disabled={!canBuy || busy}
                  icon={<MaterialSymbol name="star" filled color={theme.color["on-action"]} size={theme.space.md} />}
                  label={
                    snapshot && snapshot.balance < selected.cost
                      ? `${COSMOS_COPY.missing} ${selected.cost - snapshot.balance}`
                      : `${COSMOS_COPY.light} ${selected.cost}`
                  }
                  accessibilityLabel={
                    snapshot && snapshot.balance < selected.cost
                      ? cosmosA11y.missing(selected.name, selected.cost - snapshot.balance)
                      : cosmosA11y.light(selected.name, selected.cost)
                  }
                  onPress={() => {
                    const targetId = selected.id;
                    const feedback = `${selected.name} está acesa.`;
                    void actions.purchase(targetId, feedback).then((ok) => {
                      if (!mounted.current || !ok || reduceMotion || !visible) return;
                      clearIgnitionTimer();
                      setIgnitingStarId(targetId);
                      ignitionTimer.current = setTimeout(() => {
                        ignitionTimer.current = null;
                        if (mounted.current) {
                          setIgnitingStarId((current) =>
                            current === targetId ? null : current,
                          );
                        }
                      }, IGNITION_TIMEOUT_MS);
                    });
                  }}
                />
              )}
            </View>
          )}
        </View>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>
            {world.name}
          </Text>
          <View
            style={styles.preview}
            onLayout={(event) => setPreviewWidth(event.nativeEvent.layout.width)}
          >
            <FocusWorldPlanet
              key={world.id}
              world={world}
              size={Math.min(previewWidth, PREVIEW_MAX_SIZE)}
              progress={1}
              running={false}
              reduceMotion={reduceMotion || !visible}
            />
            {!complete && (
              <View accessible accessibilityLabel={cosmosA11y.bonus(group.bonus)} style={styles.bonus}>
                <Text allowFontScaling style={styles.cardTitle}>+{group.bonus}</Text>
                <MaterialSymbol name="star" filled color={colors.streakFlame} size={theme.space.md} />
              </View>
            )}
          </View>
          {complete && (
            <PrimaryButton
              theme={theme}
              disabled={busy || snapshot?.equipped === world.id}
              label={snapshot?.equipped === world.id ? COSMOS_COPY.equipped : COSMOS_COPY.equip}
              onPress={() => void actions.equip(world.id)}
            />
          )}
          {snapshot && snapshot.equipped !== worlds[0].id && (
            <PrimaryButton
              theme={theme}
              disabled={busy}
              label={COSMOS_COPY.useDefault}
              onPress={() => void actions.equip(worlds[0].id)}
            />
          )}
        </View>
        {!!message && (
          <Text accessibilityLiveRegion="polite" style={styles.body}>
            {message}
          </Text>
        )}
        {!snapshot && !!message && (
          <PrimaryButton
            theme={theme}
            label={COSMOS_COPY.retry}
            onPress={() => void actions.reload()}
          />
        )}
      </ScrollView>
      <Modal
        visible={skyOpen}
        animationType={reduceMotion ? "none" : "fade"}
        supportedOrientations={["portrait", "landscape"]}
        onRequestClose={() => setSkyOpen(false)}
      >
        <GestureHandlerRootView style={styles.screen}>
          <SafeAreaView style={styles.screen}>
            <SkyMap
              constellations={constellations}
              worlds={worlds}
              lit={lit}
              reduceMotion={reduceMotion}
              onClose={() => setSkyOpen(false)}
              onSelect={(i) => {
                setSkyOpen(false);
                clearIgnitionTimer();
                setIgnitingStarId(null);
                setIndex(i);
                selectStar(null);
              }}
            />
          </SafeAreaView>
        </GestureHandlerRootView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.space.sm,
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.sm,
    backgroundColor: colors.sheet,
    borderBottomWidth: theme.border.widthThin,
    borderBottomColor: theme.color["border-subtle"],
    boxShadow: theme.shadow.barTop,
  },
  balancePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.sm,
    borderRadius: theme.radius.lg,
    backgroundColor: colors.card,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  skyButton: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.target.minSize / 2,
    backgroundColor: colors.card,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
  },
  disabled: { opacity: theme.button.opacityDisabled },
  balanceValue: { ...theme.font["card-title"], color: colors.text },
  content: { padding: theme.space.lg, gap: theme.space.md },
  card: {
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: colors.card,
    gap: theme.space.sm,
  },
  title: { ...theme.font.title, color: colors.text },
  body: { ...theme.font.body, color: colors.text },
  caption: { ...theme.font.label, color: colors.muted },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
  option: {
    minHeight: theme.target.minSize,
    minWidth: theme.target.minSize,
    justifyContent: "center",
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: colors.borderControl,
  },
  planetTab: {
    flexBasis: "46%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: theme.space.sm,
    paddingVertical: theme.space.sm,
    gap: theme.space.sm,
    backgroundColor: colors.card,
  },
  thumbnail: {
    width: theme.target.minSize,
    height: theme.target.minSize,
  },
  tabLabel: { flexShrink: 1 },
  selected: { backgroundColor: colors.track, borderColor: colors.focus },
  // Indicador além da cor (WCAG 1.4.1), como nos chips de filtro: rótulo em negrito.
  selectedLabel: { fontWeight: theme.font.title.fontWeight },
  pressed: { opacity: theme.motion.opacityPressed },
  preview: { alignItems: "center" },
  cardTitle: { ...theme.font["card-title"], color: colors.text },
  goalRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: theme.space.sm },
  goalTitle: { flexGrow: 1 },
  goal: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  goalValue: { ...theme.font["card-title"], color: colors.text },
  progressTrack: {
    width: theme.size.dialogIcon,
    height: theme.space.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.progress.track,
    overflow: "hidden",
    marginRight: theme.primitive["space-4"],
  },
  progressFill: { height: "100%", borderRadius: theme.radius.md, overflow: "hidden" },
  hintRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: theme.primitive["space-4"] },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
  chip: { flexDirection: "row", alignItems: "center", gap: theme.primitive["space-4"] },
  actionBar: {
    gap: theme.space.sm,
    padding: theme.space.md,
    borderRadius: theme.radius.md,
    backgroundColor: colors.track,
  },
  bonus: {
    position: "absolute",
    top: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.primitive["space-4"],
    paddingHorizontal: theme.space.sm,
    paddingVertical: theme.primitive["space-4"],
    borderRadius: theme.radius.lg,
    backgroundColor: colors.card,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
  },
});
