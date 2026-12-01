import { LocalDate } from "@/model/entities/localDate";
import { createStreakStar, type Star } from "@/model/entities/star";
import {
  advanceCosmosLayout,
  buildCosmosGraph,
  COSMOS_REST_ALPHA,
  createCosmosLayout,
  isLit,
  settleCosmosLayout,
  stepCosmosLayout,
} from "@/view/cosmosGraph";

const streakRun = (start: string, days: number): Star[] => {
  const first = LocalDate.parse(start);
  return Array.from({ length: days }, (_, index) =>
    createStreakStar(first.addDays(index), `${first.addDays(index).toString()}T10:00:00-03:00`),
  );
};

const achievement = (id: string, date: string): Star => ({
  id: `star-achievement-${id}`,
  sourceType: "achievement",
  eventKey: `achievement:${id}`,
  earnedDate: LocalDate.parse(date),
  createdAt: `${date}T20:00:00-03:00`,
});

const edgeBetween = (graph: ReturnType<typeof buildCosmosGraph>, a: string, b: string) =>
  graph.edges.find((edge) => (edge.a === a && edge.b === b) || (edge.a === b && edge.b === a));

describe("buildCosmosGraph", () => {
  it("fica vazio sem estrelas", () => {
    const graph = buildCosmosGraph([]);

    expect(graph.nodes).toEqual([]);
    expect(graph.edges).toEqual([]);
  });

  it("liga cada estrela de sequência à do dia anterior e numera os dias da sequência", () => {
    const stars = streakRun("2026-11-01", 3);
    const graph = buildCosmosGraph(stars);

    expect(graph.nodes.map((node) => node.dayInRun)).toEqual([1, 2, 3]);
    expect(edgeBetween(graph, stars[0].id, stars[1].id)?.bridge).toBe(false);
    expect(edgeBetween(graph, stars[1].id, stars[2].id)?.bridge).toBe(false);
    expect(edgeBetween(graph, stars[0].id, stars[2].id)).toBeUndefined();
  });

  it("acrescenta o atalho de três dias a cada dois dias, a partir do quarto", () => {
    const stars = streakRun("2026-11-01", 6);
    const graph = buildCosmosGraph(stars);

    expect(edgeBetween(graph, stars[0].id, stars[3].id)).toBeDefined();
    expect(edgeBetween(graph, stars[2].id, stars[5].id)).toBeDefined();
    expect(edgeBetween(graph, stars[1].id, stars[4].id)).toBeUndefined();
  });

  it("liga duas sequências por uma ponte tracejada e reinicia a contagem de dias", () => {
    const first = streakRun("2026-11-01", 2);
    const second = streakRun("2026-11-10", 2);
    const graph = buildCosmosGraph([...first, ...second]);

    expect(edgeBetween(graph, first[1].id, second[0].id)?.bridge).toBe(true);
    expect(graph.nodes.map((node) => node.dayInRun)).toEqual([1, 2, 1, 2]);
    expect(graph.nodes).toHaveLength(4);
  });

  it("liga a conquista ao dia em que foi ganha", () => {
    const stars = streakRun("2026-11-01", 3);
    const goal = achievement("three-days", "2026-11-03");
    const graph = buildCosmosGraph([...stars, goal]);

    expect(edgeBetween(graph, stars[2].id, goal.id)).toBeDefined();
    expect(graph.nodes[3]).toMatchObject({ kind: "achievement", dayInRun: 0, order: 3 });
  });

  it("liga as conquistas entre si na ordem em que foram ganhas", () => {
    const stars = streakRun("2026-11-01", 5);
    const first = achievement("a", "2026-11-03");
    const second = achievement("b", "2026-11-05");
    const graph = buildCosmosGraph([stars[0], stars[1], stars[2], first, stars[3], stars[4], second]);

    expect(edgeBetween(graph, first.id, second.id)).toBeDefined();
  });

  it("conta ligações como grau e deixa a vizinhança simétrica", () => {
    const stars = streakRun("2026-11-01", 3);
    const graph = buildCosmosGraph(stars);

    expect(graph.nodes.map((node) => node.degree)).toEqual([1, 2, 1]);
    expect(graph.neighbors.get(stars[0].id)?.has(stars[1].id)).toBe(true);
    expect(graph.neighbors.get(stars[1].id)?.has(stars[0].id)).toBe(true);
  });
});

describe("layout da constelação", () => {
  const graph = buildCosmosGraph([...streakRun("2026-11-01", 9), ...streakRun("2026-11-20", 12)]);

  it("é determinístico para as mesmas estrelas", () => {
    const first = createCosmosLayout(graph, 358, 500);
    const second = createCosmosLayout(graph, 358, 500);

    expect(first.points.map((point) => [point.x, point.y])).toEqual(second.points.map((point) => [point.x, point.y]));
  });

  it("encaixa todas as estrelas na área visível e já nasce assentado", () => {
    const layout = createCosmosLayout(graph, 358, 500);

    layout.points.forEach((point) => {
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThanOrEqual(358);
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeLessThanOrEqual(500);
    });
    expect(layout.alpha).toBe(0);
  });

  it("arrastar uma estrela puxa as vizinhas e a física assenta de novo", () => {
    const layout = createCosmosLayout(graph, 358, 500);
    const neighborIndex = 1;
    const before = { ...layout.points[neighborIndex] };
    const dragged = layout.points[0];
    dragged.fixed = true;
    dragged.fx = dragged.x + 120;
    dragged.fy = dragged.y;
    layout.alpha = 0.6;

    for (let i = 0; i < 30; i += 1) advanceCosmosLayout(layout, true);

    expect(layout.points[neighborIndex].x).toBeGreaterThan(before.x);
    dragged.fixed = false;
    let running = true;
    for (let i = 0; i < 400 && running; i += 1) running = advanceCosmosLayout(layout, false);
    expect(running).toBe(false);
    expect(layout.alpha).toBeLessThanOrEqual(COSMOS_REST_ALPHA);
  });

  it("assenta de uma vez com movimento reduzido", () => {
    const layout = createCosmosLayout(graph, 358, 500);
    layout.alpha = 1;

    settleCosmosLayout(layout);

    expect(layout.alpha).toBe(0);
  });

  it("não desloca estrelas quando não há energia", () => {
    const layout = createCosmosLayout(graph, 358, 500);
    const before = layout.points.map((point) => [point.x, point.y]);

    stepCosmosLayout(layout, 0);

    expect(layout.points.map((point) => [point.x, point.y])).toEqual(before);
  });

  it("assenta com muitas estrelas dentro do orçamento", () => {
    const many = buildCosmosGraph(streakRun("2026-01-01", 300));
    const layout = createCosmosLayout(many, 358, 500);

    expect(layout.points).toHaveLength(300);
    expect(layout.points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))).toBe(true);
  });
});

describe("isLit", () => {
  const stars = streakRun("2026-11-01", 4);
  const graph = buildCosmosGraph(stars);

  it("acende tudo sem seleção", () => {
    expect(isLit(graph, null, stars[3].id)).toBe(true);
  });

  it("com seleção acende a estrela e as vizinhas e apaga o resto", () => {
    expect(isLit(graph, stars[1].id, stars[1].id)).toBe(true);
    expect(isLit(graph, stars[1].id, stars[0].id)).toBe(true);
    expect(isLit(graph, stars[1].id, stars[3].id)).toBe(false);
  });
});
