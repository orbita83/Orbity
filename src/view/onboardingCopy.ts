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
    title: "Boas-vindas ao Orbity",
    body: "Organize tarefas, rotinas e hábitos de estudo num só lugar, no seu ritmo.",
  },
  {
    title: "Planeje seus estudos",
    body: "Crie tarefas com data e categoria e monte rotinas para os dias que fazem sentido para você.",
  },
  {
    title: "Seu planeta cresce com você",
    body: "Cada dia de estudo soma na sua sequência. Se precisar de uma pausa, suas conquistas continuam com você.",
  },
  {
    title: "Foco que vira estrela",
    body: "Use o Modo Foco para estudar sem distrações. Suas conquistas viram estrelas na sua constelação, no Cosmos.",
  },
];

export const ONBOARDING_COPY = {
  splash: {
    brand: "Orbity",
    slogan: "Seu universo de estudos, no seu ritmo.",
    loadingLabel: "Carregando apresentação do Orbity",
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
  // Ilustração do passo 2 (exemplos fictícios, só para mostrar o formato).
  plan: {
    doneTask: { title: "Revisar funções", detail: "Matemática · 08:00" },
    openTask: { title: "Ler capítulo 3", detail: "Literatura · 14:00" },
    routine: { title: "Rotina de leitura", detail: "Seg, qua e sex" },
    summary: "Exemplo: uma tarefa concluída, uma tarefa pendente e uma rotina de leitura.",
  },
  // Ilustração do passo 3.
  streak: {
    weekdays: ["S", "T", "Q", "Q", "S", "S", "D"],
    weekdayNames: ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"],
    activeDays: 3,
  },
  // Ilustração do passo 4.
  focus: {
    chip: "Foco de 25 min",
    summary: "Exemplo: uma constelação com três estrelas conquistadas e duas por conquistar.",
  },
  welcome: "Ilustração de um planeta com anel.",
  // Texto visível do botão de pular; o nome falado continua sendo `skip` (começa pelo texto visível).
  skipText: "Pular",
} as const;

/** Resumo falado da ilustração do passo 3, com os dias marcados por extenso (#400). */
export function formatStreakSummary(): string {
  const { weekdayNames, activeDays } = ONBOARDING_COPY.streak;
  const days = weekdayNames.slice(0, activeDays);
  const list = days.length > 1 ? `${days.slice(0, -1).join(", ")} e ${days[days.length - 1]}` : (days[0] ?? "");
  return `Exemplo: sequência de ${activeDays} dias, com ${list} marcadas.`;
}

export function formatStepLabel(step: number, total: number): string {
  return ONBOARDING_COPY.stepLabel.replace("{step}", String(step)).replace("{total}", String(total));
}
