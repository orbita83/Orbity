import { useMemo, useState } from "react";
import { type LayoutChangeEvent, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { COSMOS_COPY, starAccessibilityLabel, starName } from "../cosmosCopy";
import { isLit, type CosmosGraph as CosmosGraphData, type CosmosNode } from "../cosmosGraph";
import { COSMOS_TAP_SLOP, useCosmosGraphMotion, type CosmosNodeDrag } from "../useCosmosGraphMotion";
import { constellationTokens, cosmicBorders, cosmicColors, themes } from "../theme/tokens";
import { MaterialSymbol } from "./MaterialSymbol";

const theme = themes.cosmic;

// Geometria do desenho (grade do protótipo, tela 4), em dp antes do zoom.
const STAR_PATH = "M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z";
const LABEL_GAP = 2;
const LABEL_MAX_WIDTH = 96;
const DASH = "4 4";
const constellation = constellationTokens;

const nodeSize = (node: CosmosNode): number =>
  node.kind === "achievement"
    ? constellation.nodeAchievementSize
    : node.degree >= constellation.nodeStreakLinkedFrom
      ? constellation.nodeStreakSizeLinked
      : constellation.nodeStreakSize;

export type CosmosGraphProps = {
  graph: CosmosGraphData;
  selectedId: string | null;
  reduceMotion?: boolean;
  onSelect: (id: string | null) => void;
};

type StarTouchProps = {
  index: number;
  node: CosmosNode;
  x: number;
  y: number;
  selected: boolean;
  drag: CosmosNodeDrag;
  onSelect: (id: string | null) => void;
};

/**
 * Área de toque de uma estrela: toque seleciona, arrastar solta a estrela (as vizinhas seguem). Fica num
 * `View` com responder próprio (um `Pressable` sobrescreveria os handlers do gesto); o leitor de tela ativa
 * pela ação "activate".
 */
const StarTouch = ({ index, node, x, y, selected, drag, onSelect }: StarTouchProps) => {
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => drag.begin(index),
        onPanResponderMove: (_event, gesture) => {
          if (Math.abs(gesture.dx) + Math.abs(gesture.dy) <= COSMOS_TAP_SLOP) return;
          drag.move(index, gesture.dx, gesture.dy);
        },
        onPanResponderRelease: (_event, gesture) => {
          drag.end(index);
          if (Math.abs(gesture.dx) + Math.abs(gesture.dy) <= COSMOS_TAP_SLOP) onSelect(node.id);
        },
        onPanResponderTerminate: () => drag.end(index),
      }),
    [drag, index, node.id, onSelect],
  );
  const hit = node.kind === "achievement" ? constellation.hitAchievement : constellation.hitStreak;
  return (
    <View
      {...responder.panHandlers}
      accessible
      accessibilityRole="button"
      accessibilityLabel={starAccessibilityLabel(node)}
      accessibilityState={{ selected }}
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={() => onSelect(node.id)}
      style={[styles.hit, { left: x - hit / 2, top: y - hit / 2, width: hit, height: hit }]}
    />
  );
};

/**
 * Constelação em grafo, no estilo do Obsidian (RF-0018, FL-0012): as estrelas são nós; arrastar uma puxa as
 * vizinhas, arrastar o fundo move o mapa e os botões controlam o zoom. Tocar numa estrela acende ela e as
 * vizinhas. A lista de estrelas é a alternativa sem gesto. Sem brilho (ODS 1.2).
 */
export const CosmosGraph = ({ graph, selectedId, reduceMotion = false, onSelect }: CosmosGraphProps) => {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) => (current.width === width && current.height === height ? current : { width, height }));
  };
  return (
    <View
      accessibilityLabel={COSMOS_COPY.graphLabel}
      accessibilityRole="none"
      style={styles.viewport}
      onLayout={onLayout}
    >
      {size.width > 0 && size.height > 0 ? (
        <CosmosGraphCanvas
          graph={graph}
          width={size.width}
          height={size.height}
          selectedId={selectedId}
          reduceMotion={reduceMotion}
          onSelect={onSelect}
        />
      ) : null}
    </View>
  );
};

type CanvasProps = CosmosGraphProps & { width: number; height: number };

const CosmosGraphCanvas = ({ graph, width, height, selectedId, reduceMotion = false, onSelect }: CanvasProps) => {
  const { layout, viewport, zoomIn, zoomOut, recenter, beginPan, panBy, drag } = useCosmosGraphMotion(
    graph,
    width,
    height,
    reduceMotion,
  );
  const background = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: beginPan,
        onPanResponderMove: (_event, gesture) => {
          if (Math.abs(gesture.dx) + Math.abs(gesture.dy) <= COSMOS_TAP_SLOP) return;
          panBy(gesture.dx, gesture.dy);
        },
        onPanResponderRelease: (_event, gesture) => {
          if (Math.abs(gesture.dx) + Math.abs(gesture.dy) <= COSMOS_TAP_SLOP) onSelect(null);
        },
      }),
    [beginPan, onSelect, panBy],
  );

  const indexById = new Map(graph.nodes.map((node, index) => [node.id, index]));
  const showAllLabels = viewport.zoom >= constellation.labelZoom;

  return (
    <>
      <View {...background.panHandlers} style={styles.fill}>
        <View
          style={[
            styles.layer,
            { width, height, transform: [{ translateX: viewport.panX }, { translateY: viewport.panY }, { scale: viewport.zoom }] },
          ]}
        >
          <Svg width={width} height={height} style={styles.fill} accessible={false} pointerEvents="none">
            {graph.edges.map((edge) => {
              const a = layout.points[indexById.get(edge.a) ?? -1];
              const b = layout.points[indexById.get(edge.b) ?? -1];
              if (!a || !b) return null;
              const touches = selectedId !== null && (edge.a === selectedId || edge.b === selectedId);
              const dimmed = selectedId !== null && !touches;
              return (
                <Line
                  key={`${edge.a}-${edge.b}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={touches ? cosmicColors.action : cosmicColors.text}
                  strokeOpacity={
                    touches
                      ? 1
                      : dimmed
                        ? constellation.dimOpacity * constellation.edgeOpacity
                        : edge.bridge
                          ? constellation.edgeBridgeOpacity
                          : constellation.edgeOpacity
                  }
                  strokeWidth={touches ? constellation.edgeActiveWidth : theme.border.widthThin}
                  strokeDasharray={edge.bridge ? DASH : undefined}
                />
              );
            })}
            {graph.nodes.map((node, index) => {
              const point = layout.points[index];
              const selected = node.id === selectedId;
              const lit = isLit(graph, selectedId, node.id);
              const color = selected || (selectedId !== null && lit) ? cosmicColors.text : node.kind === "achievement" ? cosmicColors.focus : cosmicColors.muted;
              const sizeOfNode = nodeSize(node);
              return (
                <NodeShape
                  key={node.id}
                  node={node}
                  x={point.x}
                  y={point.y}
                  size={sizeOfNode}
                  color={color}
                  selected={selected}
                  opacity={lit ? 1 : constellation.dimOpacity}
                />
              );
            })}
          </Svg>

          {graph.nodes.map((node, index) => {
            const point = layout.points[index];
            return (
              <StarTouch
                key={node.id}
                index={index}
                node={node}
                x={point.x}
                y={point.y}
                selected={node.id === selectedId}
                drag={drag}
                onSelect={onSelect}
              />
            );
          })}

          {graph.nodes.map((node, index) => {
            const lit = isLit(graph, selectedId, node.id);
            const show = node.kind === "achievement" || node.id === selectedId || showAllLabels || (selectedId !== null && lit);
            if (!show) return null;
            const point = layout.points[index];
            return (
              <Text
                key={`label-${node.id}`}
                accessible={false}
                importantForAccessibility="no"
                allowFontScaling
                numberOfLines={1}
                pointerEvents="none"
                style={[
                  styles.label,
                  {
                    left: point.x - LABEL_MAX_WIDTH / 2,
                    top: point.y + nodeSize(node) / 2 + LABEL_GAP,
                    opacity: lit ? 1 : constellation.dimOpacity,
                  },
                  (node.kind === "achievement" || node.id === selectedId) && styles.labelStrong,
                ]}
              >
                {starName(node.order)}
              </Text>
            );
          })}
        </View>
      </View>

      <View pointerEvents="none" style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={styles.legendDot} />
          <Text allowFontScaling style={styles.legendLabel}>{COSMOS_COPY.legendStreak}</Text>
        </View>
        <View style={styles.legendItem}>
          <Svg width={theme.space.md - theme.space.sm / 2} height={theme.space.md - theme.space.sm / 2} viewBox="0 0 24 24">
            <Path d={STAR_PATH} fill={cosmicColors.focus} />
          </Svg>
          <Text allowFontScaling style={styles.legendLabel}>{COSMOS_COPY.legendAchievement}</Text>
        </View>
      </View>

      {selectedId === null ? (
        <Text pointerEvents="none" allowFontScaling style={styles.hint}>{COSMOS_COPY.hint}</Text>
      ) : null}

      <View style={styles.controls}>
        <ZoomButton label={COSMOS_COPY.zoomIn} icon="add" onPress={zoomIn} />
        <ZoomButton label={COSMOS_COPY.zoomOut} icon="remove" onPress={zoomOut} />
        <ZoomButton label={COSMOS_COPY.recenter} icon="my_location" onPress={recenter} />
      </View>
    </>
  );
};

type NodeShapeProps = {
  node: CosmosNode;
  x: number;
  y: number;
  size: number;
  color: string;
  selected: boolean;
  opacity: number;
};

const SelectionRing = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <Circle
    cx={x}
    cy={y}
    r={size / 2 + theme.focus.ringWidth}
    fill="none"
    stroke={cosmicColors.action}
    strokeWidth={theme.focus.ringWidth}
  />
);

const NodeShape = ({ node, x, y, size, color, selected, opacity }: NodeShapeProps) => {
  if (node.kind === "achievement") {
    const scale = size / 24;
    return (
      <>
        {selected ? <SelectionRing x={x} y={y} size={size} /> : null}
        <Path
          d={STAR_PATH}
          fill={color}
          opacity={opacity}
          transform={`translate(${x - size / 2} ${y - size / 2}) scale(${scale})`}
        />
      </>
    );
  }
  return (
    <>
      {selected ? <SelectionRing x={x} y={y} size={size} /> : null}
      <Circle cx={x} cy={y} r={size / 2} fill={color} opacity={opacity} />
    </>
  );
};

type ZoomButtonProps = { label: string; icon: "add" | "remove" | "my_location"; onPress: () => void };

const ZoomButton = ({ label, icon, onPress }: ZoomButtonProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({ pressed }) => [styles.control, pressed && styles.controlPressed]}
  >
    <MaterialSymbol name={icon} color={theme.color["on-surface"]} size={theme.space.lg} />
  </Pressable>
);

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
    overflow: "hidden",
    borderRadius: theme.radius.lg,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.card,
    backgroundColor: theme.color.surface,
  },
  fill: { ...StyleSheet.absoluteFill },
  layer: { position: "absolute", left: 0, top: 0 },
  hit: { position: "absolute", borderRadius: theme.radius.xl },
  label: {
    position: "absolute",
    width: LABEL_MAX_WIDTH,
    textAlign: "center",
    ...theme.font.caption,
    fontWeight: "500",
    color: theme.color["on-surface-variant"],
  },
  labelStrong: { fontWeight: "600", color: theme.color["on-surface"] },
  legend: { position: "absolute", left: theme.space.md - theme.space.sm / 2, top: theme.space.sm + 2, flexDirection: "row", gap: theme.space.md - theme.space.sm / 2 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: theme.space.sm - 2 },
  legendDot: { width: theme.space.sm, height: theme.space.sm, borderRadius: theme.space.sm / 2, backgroundColor: cosmicColors.muted },
  legendLabel: { ...theme.font.caption, color: theme.color["on-surface-variant"] },
  hint: { position: "absolute", left: theme.space.md - theme.space.sm / 2, bottom: theme.space.sm, ...theme.font.caption, color: cosmicColors.inactive },
  controls: { position: "absolute", right: theme.space.sm, top: theme.space.sm, gap: theme.space.sm / 2 },
  control: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: cosmicBorders.sheet,
    backgroundColor: cosmicColors.sheet,
  },
  controlPressed: { opacity: theme.feedback.pressedOpacity },
});
