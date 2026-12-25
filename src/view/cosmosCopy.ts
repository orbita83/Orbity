import { formatStardust } from "./stardustCopy";

/** Textos do Cosmos. Na tela, o mínimo; os detalhes ficam nos rótulos acessíveis. */
export const COSMOS_COPY = {
  hintLabel: "Dica",
  hint: "Toque numa estrela para ver o custo",
  light: "Acender",
  missing: "Faltam",
  equip: "Equipar no foco",
  equipped: "Equipado no foco",
  useDefault: "Usar Observatório de Índigo",
  retry: "Tentar novamente",
  skyOpen: "Abrir mapa do céu",
  skyTitle: "Seu céu",
  skyClose: "Fechar",
  skyZoomIn: "Aproximar",
  skyZoomOut: "Afastar",
  skyCenter: "Centralizar",
  skyEmpty: "Complete uma constelação para vê-la aqui",
  shop: "Meus astros",
  shopSubtitle: (done: number, total: number) => `${done} de ${total} astros desbloqueados`,
  shopDone: "Desbloqueado",
  shopAlwaysAvailable: "Sempre disponível",
  shopClose: "Fechar meus astros",
  revealHint: (missing: number, name: string) =>
    missing === 1
      ? `Acenda a última estrela de ${name} para revelar o astro`
      : `Acenda as ${missing} estrelas que faltam em ${name} para revelar o astro`,
  unlocked: (planet: string) => `Astro revelado: ${planet}!`,
  guideStarTitle: "Acenda sua primeira estrela",
  guideStarBody:
    "Conclua tarefas e sessões de foco para ganhar poeira estelar. Depois toque numa estrela do mapa e em Acender.",
  guidePlanetTitle: "Astro bloqueado",
  guidePlanetBody: (name: string, missing: number) =>
    `Acenda as estrelas de ${name}, logo abaixo, para revelar este astro. Faltam ${stars(missing)}.`,
  guideCoinsTitle: "Falta poeira estelar",
  guideCoinsBody: "Conclua tarefas e sessões de foco para ganhar poeira estelar. Toque na nave para ver como funciona.",
  ship: "Abrir tutorial: como revelar astros",
  tutorialTitle: "Como revelar astros",
  tutorialSteps: [
    { title: "Ganhe poeira estelar", body: "Conclua tarefas e sessões de foco." },
    { title: "Escolha uma estrela", body: "Toque nela para ver o preço." },
    { title: "Acenda", body: "Use sua poeira estelar no botão Acender." },
    { title: "Revele o astro", body: "Acenda todas as estrelas para revelar e equipar o astro." },
  ],
  tutorialStep: (step: number, total: number) => `Passo ${step} de ${total}`,
  tutorialPrev: "Anterior",
  tutorialNext: "Próximo",
  tutorialDone: "Entendi",
  tutorialClose: "Fechar tutorial",
  guideClose: "Fechar orientação",
};

function stars(n: number) {
  return n === 1 ? "1 estrela" : `${n} estrelas`;
}

export const cosmosA11y = {
  progress: (lit: number, total: number, planet: string) =>
    `${lit} de ${total} estrelas acesas para liberar ${planet}`,
  star: (name: string, lit: boolean, cost: number) =>
    lit ? `${name}, acesa` : `${name}, apagada, custa ${formatStardust(cost)}`,
  light: (name: string, cost: number) => `Acender ${formatStardust(cost)} em ${name}`,
  missing: (name: string, missing: number) => `Faltam ${formatStardust(missing)} para acender ${name}`,
  bonus: (bonus: number) => `Bônus ao completar: ${formatStardust(bonus)}`,
  shopButton: (done: number, total: number) =>
    `Abrir meus astros, ${done} de ${total} astros desbloqueados`,
  shopCard: (name: string, planet: string, lit: number, total: number) =>
    lit === total
      ? `${planet}, constelação ${name}, desbloqueado`
      : `${planet}, constelação ${name}, bloqueado, ${lit} de ${total} estrelas acesas`,
  shopCardAlwaysAvailable: (planet: string) => `${planet}, sempre disponível`,
  previewLocked: (planet: string, missing: number) =>
    `${planet}, bloqueado. Faltam ${stars(missing)} para revelar`,
  skyConstellation: (name: string, planet: string | undefined) => `${name}, ${planet}, completa`,
};
