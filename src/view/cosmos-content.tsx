import { useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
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
import { planetImages } from "./planetImages";
import { cosmicBorders, cosmicColors as colors, themes } from "./theme/tokens";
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
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.caption}>
          Complete blocos de foco para ganhar estrelas. Use o saldo para acender
          uma constelação e liberar seu planeta.
        </Text>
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
          <Text accessibilityRole="header" style={styles.title}>
            {group.name}
          </Text>
          <Text style={styles.caption}>
            {group.theme} · {count} de {group.stars.length} acesas
          </Text>
          <ConstellationMap
            constellation={group}
            lit={lit}
            selectedId={selectedId}
            ignitingStarId={ignitingStarId}
            reduceMotion={reduceMotion}
            active={visible}
            onSelectStar={selectStar}
          />
          {group.stars.map((star) => (
            <Pressable
              key={star.id}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedId === star.id }}
              style={({ pressed }) => [
                styles.option,
                selectedId === star.id && styles.selected,
                pressed && styles.pressed,
              ]}
              onPress={() => selectStar(star.id)}
            >
              <Text style={styles.body}>
                {star.name} ·{" "}
                {lit.includes(star.id) ? "★ Acesa" : `☆ ${star.cost} estrelas`}
              </Text>
            </Pressable>
          ))}
          {selected && (
            <>
              <Text style={styles.body}>{selected.reflection}</Text>
              {!lit.includes(selected.id) && (
                <PrimaryButton
                  theme={theme}
                  disabled={!canBuy || busy}
                  label={`Acender ${selected.name} por ${selected.cost} estrelas`}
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
              {snapshot &&
                !lit.includes(selected.id) &&
                snapshot.balance < selected.cost && (
                  <Text style={styles.caption}>
                    Faltam {selected.cost - snapshot.balance} estrelas.
                  </Text>
                )}
            </>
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
          </View>
          <Text style={styles.caption}>
            {complete
              ? "Disponível no modo foco"
              : `Complete ${group.name} para liberar este planeta e ganhar ${group.bonus} estrelas.`}
          </Text>
          {complete && (
            <PrimaryButton
              theme={theme}
              disabled={busy || snapshot?.equipped === world.id}
              label={
                snapshot?.equipped === world.id
                  ? "Equipado no foco"
                  : "Equipar no foco"
              }
              onPress={() => void actions.equip(world.id)}
            />
          )}
          {snapshot && snapshot.equipped !== worlds[0].id && (
            <PrimaryButton
              theme={theme}
              disabled={busy}
              label="Usar Observatório de Índigo"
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
            label="Tentar novamente"
            onPress={() => void actions.reload()}
          />
        )}
      </ScrollView>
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
  pressed: { opacity: theme.motion.opacityPressed },
  preview: { alignItems: "center" },
});
