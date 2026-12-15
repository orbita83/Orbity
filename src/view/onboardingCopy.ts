/**
 * Textos do onboarding (F0). Seguem o protótipo do Claude Design (telas 0.1 a 0.4, issue #147).
 * Nenhum texto pode ter termo punitivo (design-system/01-principios.md).
 */
export type OnboardingStepCopy = {
  title: string;
  body: string;
};

export const ONBOARDING_STEPS: readonly OnboardingStepCopy[] = [
  {
    title: "Seu universo de estudos",
    body: "Tarefas, rotinas e foco num só lugar, no seu ritmo.",
  },
  {
    title: "Conclua e veja acontecer",
    body: "O dia entra na sua sequência e você ganha a poeira estelar de hoje.",
  },
  {
    title: "Foque no seu tempo",
    body: "Escolha quantos minutos estudar. Se precisar sair, o foco pausa e o tempo fica guardado.",
  },
  {
    title: "Revele seu planeta",
    body: "Com poeira estelar você acende estrelas. Constelação completa, planeta seu.",
  },
];

export const ONBOARDING_COPY = {
  splash: {
    brand: "Orbity",
    slogan: "Seu universo de estudos, no seu ritmo.",
    continueText: "Continuar",
    continueLabel: "Continuar para a apresentação",
    continueHint: "Avança para o primeiro passo do onboarding.",
  },
  stepLabel: "Passo {step} de {total}",
  skip: "Pular apresentação",
  skipHint: "Vai direto para a tela inicial.",
  next: "Próximo",
  back: "Voltar",
  backHint: "Volta ao passo anterior. Também é possível deslizar para a direita.",
  start: "Começar",
  // Demonstração do passo 1: o planeta com o que o app reúne em órbita (tarefa, rotina e foco).
  universe: {
    summary: "Um planeta com anel, com uma tarefa, uma rotina e um foco em órbita.",
  },
  // Demonstração do passo 2 (exemplos fictícios, só para mostrar o formato). Concluir a primeira atividade
  // do dia entra na sequência e rende 1 de poeira estelar (homeCopy: "progress.starInvite").
  conclude: {
    tasks: [
      { title: "Revisar funções", detail: "Matemática · 08:00" },
      { title: "Ler capítulo 3", detail: "Literatura · 14:00" },
    ],
    completeLabel: "Concluir {title}",
    streakUnit: "dias seguidos",
    weekdays: ["S", "T", "Q", "Q", "S", "S", "D"],
    weekdayNames: ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"],
    // Segunda e terça já estudadas; hoje é quarta.
    studiedBefore: 2,
    todayIndex: 2,
    startBalance: 12,
    reward: 1,
    // Dito junto com a sequência quando a primeira conclusão do dia rende poeira estelar.
    earned: "Você ganhou {amount} de poeira estelar hoje.",
  },
  // Demonstração do passo 3: uma poeira estelar por 10 minutos do bloco, arredondando para cima (mesma
  // conta de `focusStarsPerBlock`, RF-0017). As durações são as do Modo Foco (`FOCUS_DURATIONS`).
  focus: {
    unit: "min",
    durations: [5, 10, 15, 20, 25, 30, 45],
    startMinutes: 15,
    minutesPerStar: 10,
    decrease: "Diminuir duração",
    increase: "Aumentar duração",
    adjustable: "Duração do foco",
    minutesA11y: "{minutes} minutos",
    reward: "{amount} de poeira estelar por bloco",
  },
  // Demonstração do passo 4: a constelação Lyra do Cosmos, com os preços, as posições (em %) e o bônus
  // reais. As duas últimas estrelas começam apagadas; acendê-las completa a constelação.
  reveal: {
    constellation: "Constelação Lyra",
    planet: "Cristais de Lyra",
    revealed: "{planet} revelado!",
    bonusText: "Bônus de {amount} de poeira estelar",
    lightLabel: "Acender {star} por {cost} de poeira estelar",
    litLabel: "{star} acesa",
    startBalance: 13,
    bonus: 4,
    stars: [
      { name: "Vega", cost: 3, x: 24, y: 30, lit: true },
      { name: "Epsilon Lyrae", cost: 3, x: 42, y: 22, lit: true },
      { name: "Zeta Lyrae", cost: 4, x: 48, y: 44, lit: true },
      { name: "Sheliak", cost: 4, x: 68, y: 72, lit: false },
      { name: "Sulafat", cost: 5, x: 78, y: 52, lit: false },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 2],
    ],
  },
  // Texto visível do botão de pular; o nome falado continua sendo `skip` (começa pelo texto visível).
  skipText: "Pular",
} as const;

/** Resumo falado da semana do passo 2, com os dias estudados por extenso. */
export function formatWeekSummary(studiedToday: boolean): string {
  const { weekdayNames, studiedBefore, todayIndex } = ONBOARDING_COPY.conclude;
  const studied = weekdayNames.slice(0, studiedBefore + (studiedToday ? 1 : 0));
  const list = studied.length > 1 ? `${studied.slice(0, -1).join(", ")} e ${studied[studied.length - 1]}` : (studied[0] ?? "");
  return `Sequência de ${studied.length} dias, com ${list} estudados. Hoje é ${weekdayNames[todayIndex]}.`;
}

/** Poeira estelar de um bloco de foco: uma por 10 minutos, arredondando para cima. */
export function focusBlockReward(minutes: number): number {
  return Math.ceil(minutes / ONBOARDING_COPY.focus.minutesPerStar);
}

export function formatStepLabel(step: number, total: number): string {
  return ONBOARDING_COPY.stepLabel.replace("{step}", String(step)).replace("{total}", String(total));
}
