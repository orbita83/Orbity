import { useEffect, useRef, useState } from "react";
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import {
  type CosmosActions,
  type CosmosState,
} from "../viewmodel/useCosmosViewModel";
import { CoinBalance } from "./components/CoinBalance";
import { CoinIcon } from "./components/CoinIcon";
import { ConstellationMap } from "./components/ConstellationMap";
import { CosmosGuideToast } from "./components/CosmosGuideToast";
import { CosmosTutorialDialog } from "./components/CosmosTutorialDialog";
import { HelpShip } from "./components/HelpShip";
import { FocusWorldPlanet } from "./components/FocusWorldPlanet";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PlanetShopDialog, ShopButton } from "./components/PlanetShopDialog";
import { PrimaryButton } from "./components/PrimaryButton";
import { SkyMap } from "./components/SkyMap";
import { useUnlockAnimation } from "./theme/useUnlockAnimation";
import { COSMOS_COPY, cosmosA11y } from "./cosmosCopy";
import { GradientSurface } from "./components/GradientSurface";
import { cosmicBorders, cosmicColors as colors, cosmicGradients, themes } from "./theme/tokens";
import { useReduceMotion } from "./theme/useReduceMotion";

const theme = themes.cosmic;
const IGNITION_TIMEOUT_MS = 800;
const PREVIEW_MAX_SIZE = theme.size.dialogIcon * 4;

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
  const [shopOpen, setShopOpen] = useState(false);
  const [reveal, setReveal] = useState<{ id: string; playing: boolean } | null>(null);
  const [celebratedId, setCelebratedId] = useState<string | null>(null);
  const [guide, setGuide] = useState<{ variant: "star" } | { variant: "coins" } | { variant: "planet"; id: string } | null>(null);
  const [shipCalled, setShipCalled] = useState(false);
  const [shipSeen, setShipSeen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  // Altura real do guia, medida na tela: o conteúdo reserva esse espaço para o fim da rolagem não ficar escondido.
  const [guideHeight, setGuideHeight] = useState<number>(theme.size.dialogIcon);
  const [seenVisible, setSeenVisible] = useState(false);
  const [starGuideDue, setStarGuideDue] = useState(false);
  // Ajustes feitos durante o render: cada abertura da aba agenda o guia da primeira estrela, que só
  // aparece depois que o saldo e as estrelas carregam (nunca durante o carregamento ou após um erro).
  if (visible !== seenVisible) {
    setSeenVisible(visible);
    setStarGuideDue(visible);
    if (!visible) {
      setGuide(null);
      setTutorialOpen(false);
    }
  }
  if (starGuideDue && snapshot) {
    setStarGuideDue(false);
    if (snapshot.lit.length === 0 && !guide) setGuide({ variant: "star" });
  }
  const planets = constellations.map((item) => ({
    id: item.id,
    name: item.name,
    worldId: item.worldId,
    worldName: worlds.find((candidate) => candidate.id === item.worldId)!.name,
    lit: item.stars.filter((star) => lit.includes(star.id)).length,
    total: item.stars.length,
  }));
  // O planeta fica coberto pelo cadeado até a constelação ser completada (RF-0018 CA-06). Enquanto o
  // saldo carrega, nenhum cadeado aparece, para um planeta já revelado não piscar como bloqueado (NIE-1).
  const revealing = reveal?.id === group.id ? reveal : null;
  const previewLocked = (!!snapshot && !complete) || (!!revealing && !revealing.playing);
  const showLock = previewLocked || !!revealing?.playing;
  const unlockMotion = useUnlockAnimation(!!revealing?.playing, reduceMotion);
  const celebrated = constellations.find((item) => item.id === celebratedId);
  const celebratedWorld = celebrated && worlds.find((item) => item.id === celebrated.worldId);
  const notice = celebratedWorld ? COSMOS_COPY.unlocked(celebratedWorld.name) : null;
  const guideGroup = guide?.variant === "planet" ? constellations.find((item) => item.id === guide.id) : undefined;
  const guideMissing = guideGroup
    ? guideGroup.stars.filter((star) => !lit.includes(star.id)).length
    : 0;
  const canBuy =
    selected &&
    snapshot &&
    !lit.includes(selected.id) &&
    snapshot.balance >= selected.cost;
  // Nave de ajuda (nave-ajuda.md): aparece quando o estudante trava, ou seja, quando o saldo não dá para
  // nenhuma estrela apagada desta constelação ou quando ele toca em "Faltam N". Abrir o tutorial a
  // recolhe até a próxima vez que ele travar.
  const stuck =
    !!snapshot &&
    !complete &&
    group.stars.every((star) => lit.includes(star.id) || star.cost > snapshot.balance);
  if (!stuck && shipSeen) setShipSeen(false);
  const shipVisible = visible && !tutorialOpen && (shipCalled || (stuck && !shipSeen));
  const openTutorial = () => {
    setGuide(null);
    setShipCalled(false);
    setShipSeen(true);
    setTutorialOpen(true);
  };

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

  // O guia some sozinho depois de motion.toast.guideVisible; trocar de guia reinicia o tempo.
  useEffect(() => {
    if (!guide) return;
    const timer = setTimeout(() => setGuide(null), theme.motion.toastGuideVisible);
    return () => clearTimeout(timer);
  }, [guide]);

  // A revelação espera a ignição da última estrela terminar.
  useEffect(() => {
    if (!reveal || reveal.playing) return;
    const start = () => {
      setReveal({ id: reveal.id, playing: true });
      setCelebratedId(reveal.id);
    };
    // Se o movimento reduzido for ligado durante a espera, revela na hora.
    if (reduceMotion) {
      start();
      return;
    }
    const timer = setTimeout(start, IGNITION_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [reveal, reduceMotion]);

  // Escolher em "Meus astros" leva o planeta ao preview; se ainda estiver bloqueado, abre o guia.
  const openConstellation = (i: number) => {
    const chosen = constellations[i];
    setShopOpen(false);
    setReveal(null);
    setCelebratedId(null);
    clearIgnitionTimer();
    setIgnitingStarId(null);
    setIndex(i);
    selectStar(null);
    const done = chosen.stars.every((star) => lit.includes(star.id));
    if (snapshot && !done) {
      setGuide({ variant: "planet", id: chosen.id });
    } else if (guide?.variant === "planet") {
      setGuide(null);
    }
  };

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
            <CoinBalance balance={snapshot.balance} />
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
      <ScrollView
        contentContainerStyle={[
          styles.content,
          guide && { paddingBottom: theme.space.lg + guideHeight + theme.space.md },
        ]}
      >
        <View>
          <ShopButton
            items={planets}
            selectedIndex={index}
            disabled={!snapshot}
            onPress={() => setShopOpen(true)}
          />
          {/* A região viva fica sempre montada: o TalkBack só anuncia mudanças numa região que já existe (ACE-15). */}
          <View accessibilityLiveRegion="polite">
            {notice && (
              <View style={[styles.hintRow, styles.notice]}>
                <MaterialSymbol name="auto_awesome" color={colors.iconAccent} size={theme.space.md} />
                <Text allowFontScaling style={[styles.caption, styles.noticeText]}>
                  {notice}
                </Text>
              </View>
            )}
          </View>
        </View>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>
            {world.name}
          </Text>
          <View
            style={styles.preview}
            onLayout={(event) => setPreviewWidth(event.nativeEvent.layout.width)}
          >
            <Animated.View style={revealing?.playing ? unlockMotion.planetStyle : previewLocked && styles.dimmed}>
              <FocusWorldPlanet
                key={world.id}
                world={world}
                size={Math.min(previewWidth, PREVIEW_MAX_SIZE)}
                progress={1}
                running={false}
                reduceMotion={reduceMotion}
                // Fora da aba, a cena fica montada e só pausa: voltar não recarrega o planeta (#610, #397).
                paused={!visible}
              />
            </Animated.View>
            {showLock && (
              <Animated.View
                testID="preview-lock"
                accessible={false}
                style={[styles.previewLock, revealing?.playing && unlockMotion.lockStyle]}
              >
                <View style={styles.previewLockBadge}>
                  <MaterialSymbol name="lock" color={colors.iconAccent} size={theme.space.lg} />
                </View>
              </Animated.View>
            )}
            {!complete && (
              <View accessible accessibilityLabel={cosmosA11y.bonus(group.bonus)} style={styles.bonus}>
                <Text allowFontScaling style={styles.cardTitle}>+{group.bonus}</Text>
                <CoinIcon size="badge" />
              </View>
            )}
          </View>
          {previewLocked && (
            <View
              accessible
              accessibilityLabel={cosmosA11y.previewLocked(world.name, group.stars.length - count)}
              style={styles.hintRow}
            >
              <MaterialSymbol name="lock" color={colors.iconAccent} size={theme.space.md} />
              <Text allowFontScaling style={[styles.caption, styles.noticeText]}>
                {COSMOS_COPY.revealHint(group.stars.length - count, group.name)}
              </Text>
            </View>
          )}
          {complete && !previewLocked && (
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
          <View>
            <ConstellationMap
              constellation={group}
              lit={lit}
              selectedId={selectedId}
              ignitingStarId={ignitingStarId}
              reduceMotion={reduceMotion}
              active={visible}
              onSelectStar={selectStar}
              starLabel={(star, isLit) => cosmosA11y.star(star.name, isLit, star.cost)}
            >
              {shipVisible ? (
                <HelpShip label={COSMOS_COPY.ship} reduceMotion={reduceMotion} onPress={openTutorial} />
              ) : null}
            </ConstellationMap>
          </View>
          <>
              {!complete && (
                // Dica fixa acima do botão Acender enquanto a constelação não está completa: contorno e ícone
                // em foco, além da cor do texto.
                <View
                  testID="cosmos-star-hint"
                  accessible
                  accessibilityLabel={`${COSMOS_COPY.hintLabel}: ${COSMOS_COPY.hint}`}
                  style={styles.starHint}
                >
                  <MaterialSymbol name="touch_app" filled color={colors.focus} size={theme.space.lg} />
                  <View style={styles.starHintTexts}>
                    <Text allowFontScaling style={styles.starHintLabel}>{COSMOS_COPY.hintLabel}</Text>
                    <Text allowFontScaling style={styles.starHintText}>{COSMOS_COPY.hint}</Text>
                  </View>
                </View>
              )}
              {selected && (
                <View style={styles.actionBar}>
                  {lit.includes(selected.id) ? (
                    <>
                      <Text accessibilityRole="header" allowFontScaling style={styles.cardTitle}>
                        {selected.name}
                      </Text>
                      <Text allowFontScaling style={styles.body}>{selected.reflection}</Text>
                    </>
                  ) : (
                    <PrimaryButton
                      theme={theme}
                      disabled={busy}
                      inactive={!canBuy}
                      icon={<CoinIcon size="button" />}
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
                        if (!canBuy) {
                          // Sem moedas: cada toque mostra o guia de como ganhá-las e chama a nave.
                          if (snapshot) {
                            setGuide({ variant: "coins" });
                            setShipCalled(true);
                          }
                          return;
                        }
                        const targetId = selected.id;
                        const feedback = `${selected.name} está acesa.`;
                        const completes = count === group.stars.length - 1;
                        const groupId = group.id;
                        void actions.purchase(targetId, feedback).then((ok) => {
                          if (!mounted.current || !ok) return;
                          setGuide(null);
                          if (completes) {
                            // Sem animação, o planeta é revelado na hora, com o mesmo aviso.
                            if (reduceMotion || !visible) setCelebratedId(groupId);
                            else setReveal({ id: groupId, playing: false });
                          }
                          if (reduceMotion || !visible) return;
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
            </>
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
      {guide && (
        <View style={styles.guide} onLayout={(event) => setGuideHeight(event.nativeEvent.layout.height)}>
          <CosmosGuideToast
            key={guide.variant === "planet" ? guide.id : guide.variant}
            variant={guide.variant}
            worldId={guideGroup?.worldId}
            title={
              guide.variant === "coins"
                ? COSMOS_COPY.guideCoinsTitle
                : guideGroup
                  ? COSMOS_COPY.guidePlanetTitle
                  : COSMOS_COPY.guideStarTitle
            }
            body={
              guide.variant === "coins"
                ? COSMOS_COPY.guideCoinsBody
                : guideGroup
                  ? COSMOS_COPY.guidePlanetBody(guideGroup.name, guideMissing)
                  : COSMOS_COPY.guideStarBody
            }
            reduceMotion={reduceMotion}
            onClose={() => setGuide(null)}
          />
        </View>
      )}
      <CosmosTutorialDialog
        visible={tutorialOpen}
        worldId={world.id}
        reduceMotion={reduceMotion}
        onClose={() => setTutorialOpen(false)}
      />
      <PlanetShopDialog
        visible={shopOpen}
        items={planets}
        selectedIndex={index}
        reduceMotion={reduceMotion}
        onSelect={openConstellation}
        onClose={() => setShopOpen(false)}
      />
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
                openConstellation(i);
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
  dimmed: { opacity: theme.button.opacityDisabled },
  previewLock: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  // O cadeado cobre o centro do planeta, que continua reconhecível em volta.
  previewLockBadge: {
    width: theme.size.dialogIcon,
    height: theme.size.dialogIcon,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.size.dialogIcon / 2,
    backgroundColor: colors.card,
    borderWidth: theme.border.widthThin,
    borderColor: colors.iconAccent,
  },
  // O guia fica embaixo, acima da barra de abas: o topo é do toast global de conquista.
  guide: { position: "absolute", left: theme.space.lg, right: theme.space.lg, bottom: theme.space.md },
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
  // Um só respiro entre o mapa e o que vem abaixo dele (dica ou ação).
  hintRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.primitive["space-4"],
    marginTop: theme.space.sm,
  },
  notice: { marginTop: theme.space.sm },
  starHint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.space.sm,
    marginTop: theme.space.sm,
    minHeight: theme.target.minSize,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: colors.focus,
    backgroundColor: colors.track,
  },
  starHintTexts: { flexShrink: 1, paddingVertical: theme.space.sm },
  starHintLabel: { ...theme.font.caption, color: colors.focus, fontWeight: theme.font.title.fontWeight },
  starHintText: { ...theme.font.label, color: colors.text },
  noticeText: { flexShrink: 1 },
  // Sem fundo próprio: o botão desabilitado usa a cor de `track` e sumiria sobre ela.
  actionBar: { gap: theme.space.sm, marginTop: theme.space.sm },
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
