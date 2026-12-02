import { useState } from "react";
import { planetImages } from "./planetImages";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Line } from "react-native-svg";
import {
  type CosmosState,
  type CosmosActions,
} from "../viewmodel/useCosmosViewModel";
import { FocusWorldPlanet } from "./components/FocusWorldPlanet";
import { PrimaryButton } from "./components/PrimaryButton";
import { cosmicColors as colors, themes } from "./theme/tokens";
import { useReduceMotion } from "./theme/useReduceMotion";

const theme = themes.cosmic;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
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
  planetTab: { flexBasis: "46%", flexGrow: 1, alignItems: "center", paddingVertical: theme.space.sm, gap: theme.space.sm, backgroundColor: colors.card },
  thumbnail: { width: theme.size.dialogIcon, height: theme.size.dialogIcon, borderRadius: theme.size.dialogIcon / 2 },
  selected: { backgroundColor: colors.track, borderColor: colors.focus },
  preview: { alignItems: "center" },
});

export function CosmosContent({
  constellations,
  worlds,
  snapshot,
  message,
  busy,
  actions,
  visible,
}: CosmosState & { actions: CosmosActions }) {
  const [index, setIndex] = useState(0);
  const [selectedId, selectStar] = useState<string | null>(null);
  const reduceMotion = useReduceMotion();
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
  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 100 200" preserveAspectRatio="none">
          {Array.from({length:72}, (_, i) => <Circle key={i} cx={(i * 37 + 5) % 101}
            cy={(i * i * 17 + 11) % 199} r={i % 5 === 0 ? 0.32 : 0.16} fill={colors.muted} />)}
        </Svg>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          Cosmos
        </Text>
        <Text style={styles.body}>
          {snapshot
            ? `★ ${snapshot.balance} estrelas disponíveis`
            : "Carregando saldo…"}
        </Text>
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
                setIndex(i);
                selectStar(null);
              }}
              accessibilityLabel={item.name + ", " + worlds.find(world => world.id === item.worldId)?.name}
              style={[styles.option, styles.planetTab, index === i && styles.selected]}
            >
              <Image accessible={false} source={planetImages[item.worldId]} resizeMode="cover" style={styles.thumbnail} />
              <Text style={styles.body}>{item.name}</Text>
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
          <Svg
            width="100%"
            height={theme.size.dialogIcon * 3}
            viewBox="0 0 100 100"
            accessible={false}
          >
            {group.edges.map(([a, b]) => (
              <Line
                key={a + "-" + b}
                x1={group.stars[a]!.x}
                y1={group.stars[a]!.y}
                x2={group.stars[b]!.x}
                y2={group.stars[b]!.y}
                stroke={
                  lit.includes(group.stars[a]!.id) &&
                  lit.includes(group.stars[b]!.id)
                    ? colors.focus
                    : colors.borderControl
                }
                strokeWidth={0.7}
              />
            ))}
            {group.stars.map((star) => (
              <Circle
                key={star.id}
                cx={star.x}
                cy={star.y}
                r={star.id === selectedId ? 3.6 : 2.4}
                stroke={colors.focus}
                fill={lit.includes(star.id) ? colors.focus : colors.card}
                onPress={() => selectStar(star.id)}
              />
            ))}
          </Svg>
          {group.stars.map((star) => (
            <Pressable
              key={star.id}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedId === star.id }}
              style={[styles.option, selectedId === star.id && styles.selected]}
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
                  onPress={() =>
                    void actions.purchase(
                      selected.id,
                      count + 1 === group.stars.length
                        ? `${world.name} liberado! Bônus de ${group.bonus} estrelas.`
                        : `${selected.name} está acesa.`,
                    )
                  }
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
          <View style={styles.preview}>
            <FocusWorldPlanet
              key={world.id}
              world={world}
              size={theme.size.dialogIcon * 3}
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
}
