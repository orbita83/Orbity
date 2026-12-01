import type { Star } from "@/model/entities/star";

/**
 * Grafo da constelação (RF-0017, RF-0018, FL-0012) e a física que o posiciona, no estilo do grafo do Obsidian.
 * Módulo puro (sem React): a View só desenha as posições e chama `stepCosmosLayout` enquanto a física roda.
 *
 * - Cada estrela é um nó; só existem estrelas conquistadas (RF-0018 CA-05).
 * - Cada estrela de sequência liga à do dia anterior; conquistas ligam ao dia em que foram ganhas.
 * - A pausa entre duas sequências vira uma ponte tracejada: nenhuma estrela se perde (RN-0003 CA-02).
 */
export type CosmosNode = {
  readonly id: string;
  readonly kind: Star["sourceType"];
  /** Posição cronológica da estrela (0 = a primeira conquistada); define o nome em `cosmosCopy`. */
  readonly order: number;
  readonly earnedDate: string;
  /** Para estrelas de sequência, o dia dentro da sequência (1 = primeiro dia); 0 nas conquistas. */
  readonly dayInRun: number;
  /** Quantidade de ligações; estrelas mais ligadas são desenhadas maiores. */
  readonly degree: number;
};

export type CosmosEdge = {
  readonly a: string;
  readonly b: string;
  /** Comprimento de repouso da mola, em unidades do desenho. */
  readonly rest: number;
  readonly bridge: boolean;
};

export type CosmosGraph = {
  readonly nodes: readonly CosmosNode[];
  readonly edges: readonly CosmosEdge[];
  readonly neighbors: ReadonlyMap<string, ReadonlySet<string>>;
};

const REST_NEXT_DAY = 26;
const REST_SHORTCUT = 44;
const REST_ACHIEVEMENT = 30;
const REST_ACHIEVEMENTS = 60;
const REST_BRIDGE = 70;
/** A cada dois dias a estrela liga também à de três dias antes, para o grafo ficar orgânico. */
const SHORTCUT_SPAN = 3;

type DraftNode = { id: string; kind: Star["sourceType"]; order: number; earnedDate: string; dayInRun: number };

const isNextDay = (previous: Star, current: Star): boolean =>
  previous.earnedDate.addDays(1).equals(current.earnedDate);

export function buildCosmosGraph(stars: readonly Star[]): CosmosGraph {
  const drafts: DraftNode[] = [];
  const edges: CosmosEdge[] = [];
  const lastStreakByDate = new Map<string, string>();
  let previousAchievementId: string | null = null;
  const runIds: string[] = [];
  let previousStreak: Star | null = null;
  let previousStreakId: string | null = null;
  let dayInRun = 0;

  stars.forEach((star, order) => {
    const id = star.id;
    const date = star.earnedDate.toString();
    if (star.sourceType === "streak") {
      const continues = previousStreak !== null && isNextDay(previousStreak, star);
      dayInRun = continues ? dayInRun + 1 : 1;
      if (!continues) runIds.length = 0;
      runIds.push(id);
      drafts.push({ id, kind: "streak", order, earnedDate: date, dayInRun });
      if (previousStreakId) {
        if (continues) edges.push({ a: previousStreakId, b: id, rest: REST_NEXT_DAY, bridge: false });
        else edges.push({ a: previousStreakId, b: id, rest: REST_BRIDGE, bridge: true });
      }
      if (continues && dayInRun > SHORTCUT_SPAN && dayInRun % 2 === 0) {
        edges.push({ a: runIds[dayInRun - 1 - SHORTCUT_SPAN], b: id, rest: REST_SHORTCUT, bridge: false });
      }
      lastStreakByDate.set(date, id);
      previousStreak = star;
      previousStreakId = id;
    } else {
      drafts.push({ id, kind: "achievement", order, earnedDate: date, dayInRun: 0 });
      // Liga ao dia em que foi ganha; sem estrela de sequência nesse dia, à última estrela de sequência anterior.
      const anchor = lastStreakByDate.get(date) ?? previousStreakId;
      if (anchor) edges.push({ a: anchor, b: id, rest: REST_ACHIEVEMENT, bridge: false });
      // As conquistas também se ligam entre si, na ordem em que foram ganhas.
      if (previousAchievementId) edges.push({ a: previousAchievementId, b: id, rest: REST_ACHIEVEMENTS, bridge: false });
      previousAchievementId = id;
    }
  });

  const neighbors = new Map<string, Set<string>>(drafts.map((node) => [node.id, new Set<string>()]));
  edges.forEach((edge) => {
    neighbors.get(edge.a)?.add(edge.b);
    neighbors.get(edge.b)?.add(edge.a);
  });
  const nodes = drafts.map((node) => ({ ...node, degree: neighbors.get(node.id)?.size ?? 0 }));
  return { nodes, edges, neighbors };
}

export type CosmosPoint = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Verdadeiro enquanto o estudante arrasta a estrela: ela fica em `fx`/`fy` e as vizinhas são puxadas. */
  fixed: boolean;
  fx: number;
  fy: number;
};

export type CosmosLayout = {
  readonly graph: CosmosGraph;
  readonly width: number;
  readonly height: number;
  /** Mesma ordem de `graph.nodes`. */
  readonly points: CosmosPoint[];
  /** Energia restante da simulação: acima de `COSMOS_REST_ALPHA` a física ainda precisa de quadros. */
  alpha: number;
  scale: number;
};

/** Abaixo disso a constelação está assentada e o laço de quadros para. */
export const COSMOS_REST_ALPHA = 0.02;
const ALPHA_DECAY = 0.96;
const DAMPING = 0.8;
const MAX_STEP = 10;
const REPULSION = 380;
const SPRING = 0.08;
const BRIDGE_SPRING = 0.03;
const CENTER_PULL = 0.004;
const FIT_MARGIN = 40;
const FIT_MAX_SCALE = 1.6;
const GOLDEN_ANGLE = 2.399;
const SPIRAL_STEP = 12;
const SETTLE_MAX_TICKS = 500;
const SETTLE_MIN_TICKS = 60;
/** Orçamento de pares por assentamento inicial, para o celular de entrada não travar com muitas estrelas. */
const SETTLE_PAIR_BUDGET = 400_000;

/** Sequência pseudoaleatória fixa (LCG): o mesmo conjunto de estrelas sempre produz o mesmo desenho. */
function createRandom(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

const randomByLayout = new WeakMap<CosmosLayout, () => number>();

/**
 * Posiciona as estrelas: espiral inicial, física até assentar e um único encaixe na área visível.
 * Depois disso a física só mexe nas estrelas que o estudante arrastar.
 */
export function createCosmosLayout(graph: CosmosGraph, width: number, height: number): CosmosLayout {
  const points: CosmosPoint[] = graph.nodes.map((_node, index) => {
    const angle = index * GOLDEN_ANGLE;
    const radius = SPIRAL_STEP * Math.sqrt(index + 1);
    return {
      x: width / 2 + Math.cos(angle) * radius,
      y: height / 2 + Math.sin(angle) * radius,
      vx: 0,
      vy: 0,
      fixed: false,
      fx: 0,
      fy: 0,
    };
  });
  const layout: CosmosLayout = { graph, width, height, points, alpha: 1, scale: 1 };
  randomByLayout.set(layout, createRandom(11));

  const count = graph.nodes.length;
  const ticks = Math.max(
    SETTLE_MIN_TICKS,
    Math.min(SETTLE_MAX_TICKS, Math.floor(SETTLE_PAIR_BUDGET / Math.max(1, count * count))),
  );
  for (let i = 0; i < ticks; i += 1) stepCosmosLayout(layout, 1);
  fitLayout(layout);
  layout.alpha = 0;
  return layout;
}

function fitLayout(layout: CosmosLayout): void {
  const { points, width, height } = layout;
  if (points.length === 0) return;
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const scale = Math.min(
    (width - FIT_MARGIN * 2) / (maxX - minX || 1),
    (height - FIT_MARGIN * 2) / (maxY - minY || 1),
    FIT_MAX_SCALE,
  );
  const offsetX = (width - (maxX - minX) * scale) / 2;
  const offsetY = (height - (maxY - minY) * scale) / 2;
  points.forEach((point) => {
    point.x = offsetX + (point.x - minX) * scale;
    point.y = offsetY + (point.y - minY) * scale;
    point.vx = 0;
    point.vy = 0;
  });
  layout.scale = scale;
}

/**
 * Um passo da simulação: repulsão entre todas as estrelas, molas nas ligações, leve atração ao centro e
 * amortecimento. `alpha` escala a força. Com `alpha` ≤ 1 e sem estrela fixa a constelação assenta sozinha.
 */
export function stepCosmosLayout(layout: CosmosLayout, alpha: number): void {
  const { points, graph, width, height, scale } = layout;
  const random = randomByLayout.get(layout) ?? Math.random;
  const indexById = new Map(graph.nodes.map((node, index) => [node.id, index]));
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const p = points[i];
      const q = points[j];
      let dx = q.x - p.x;
      let dy = q.y - p.y;
      let d2 = dx * dx + dy * dy;
      if (d2 < 0.5) {
        dx = random() - 0.5;
        dy = random() - 0.5;
        d2 = 0.5;
      }
      const d = Math.sqrt(d2);
      const force = (REPULSION * scale * scale * alpha) / d2;
      p.vx -= (dx / d) * force;
      p.vy -= (dy / d) * force;
      q.vx += (dx / d) * force;
      q.vy += (dy / d) * force;
    }
  }
  graph.edges.forEach((edge) => {
    const p = points[indexById.get(edge.a) ?? -1];
    const q = points[indexById.get(edge.b) ?? -1];
    if (!p || !q) return;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const force = (d - edge.rest * scale) * (edge.bridge ? BRIDGE_SPRING : SPRING) * alpha;
    p.vx += (dx / d) * force;
    p.vy += (dy / d) * force;
    q.vx -= (dx / d) * force;
    q.vy -= (dy / d) * force;
  });
  points.forEach((point) => {
    point.vx += (width / 2 - point.x) * CENTER_PULL * alpha;
    point.vy += (height / 2 - point.y) * CENTER_PULL * alpha;
    point.vx *= DAMPING;
    point.vy *= DAMPING;
    if (point.fixed) {
      point.x = point.fx;
      point.y = point.fy;
      point.vx = 0;
      point.vy = 0;
      return;
    }
    point.x += Math.max(-MAX_STEP, Math.min(MAX_STEP, point.vx));
    point.y += Math.max(-MAX_STEP, Math.min(MAX_STEP, point.vy));
  });
}

/** Avança um quadro da física e esfria `alpha`, a menos que haja uma estrela sendo arrastada. */
export function advanceCosmosLayout(layout: CosmosLayout, dragging: boolean): boolean {
  stepCosmosLayout(layout, layout.alpha);
  if (!dragging) layout.alpha *= ALPHA_DECAY;
  return dragging || layout.alpha > COSMOS_REST_ALPHA;
}

/** Roda a física até assentar de uma vez (movimento reduzido: sem animação de quadros). */
export function settleCosmosLayout(layout: CosmosLayout): void {
  for (let i = 0; i < SETTLE_MIN_TICKS && layout.alpha > COSMOS_REST_ALPHA; i += 1) {
    stepCosmosLayout(layout, layout.alpha);
    layout.alpha *= 0.5;
  }
  layout.alpha = 0;
}

/** Estrela e suas vizinhas ficam acesas; as demais apagam. Sem seleção, todas ficam acesas. */
export function isLit(graph: CosmosGraph, selectedId: string | null, id: string): boolean {
  if (!selectedId) return true;
  return id === selectedId || Boolean(graph.neighbors.get(selectedId)?.has(id));
}

const DRAG_ALPHA = 0.6;
const RELEASE_ALPHA = 0.3;

/** Estrela agarrada pelo estudante: a posição de partida serve de referência para o arrasto. */
export function beginCosmosDrag(layout: CosmosLayout, index: number): { x: number; y: number } | null {
  const point = layout.points[index];
  return point ? { x: point.x, y: point.y } : null;
}

/**
 * Move a estrela agarrada para `(x, y)` e reaquece a física para as vizinhas seguirem. Com `instant`
 * (movimento reduzido) só a estrela acompanha o dedo; as vizinhas se ajustam ao soltar.
 */
export function moveCosmosDrag(layout: CosmosLayout, index: number, x: number, y: number, instant: boolean): void {
  const point = layout.points[index];
  if (!point) return;
  point.fixed = true;
  point.fx = x;
  point.fy = y;
  layout.alpha = Math.max(layout.alpha, DRAG_ALPHA);
  if (instant) {
    point.x = x;
    point.y = y;
  }
}

/** Solta a estrela e devolve `true` se ela foi movida (a física precisa de quadros para assentar). */
export function releaseCosmosDrag(layout: CosmosLayout, index: number): boolean {
  const point = layout.points[index];
  if (!point) return false;
  const moved = point.fixed;
  point.fixed = false;
  if (moved) layout.alpha = Math.max(layout.alpha, RELEASE_ALPHA);
  return moved;
}
