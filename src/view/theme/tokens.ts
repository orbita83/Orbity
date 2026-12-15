import type { TextStyle } from "react-native";

// Valores definidos em design-system/02-tokens.md.
export const primitives = {
  // Cores primitivas
  "blue-600": "#4F46E5",
  "purple-500": "#8B5CF6",
  "purple-600": "#9333EA",
  "purple-400": "#C084FC",
  "purple-200": "#E9D5FF",
  "neutral-0": "#FFFFFF",
  "neutral-100": "#F3F4F6",
  "neutral-200": "#E5E7EB",
  "neutral-500": "#6B7280",
  "neutral-600": "#5F6673",
  "neutral-900": "#1B1B1F",
  "success-500": "#22C55E",
  "success-700": "#15803D",
  "warning-500": "#F59E0B",
  "warning-700": "#B45309",
  "error-500": "#EF4444",
  "info-500": "#3B82F6",
  // Espaçamentos primitivos
  "space-4": 4,
  "space-8": 8,
  "space-16": 16,
  "space-24": 24,
  "space-32": 32,
} as const;

export type ThemeMode = "light" | "dark";

// Paleta global opt-in da versão 1.1; os temas 1.0 permanecem compatíveis.
// Na 1.2, `inactive` também é o puxador do painel e `unlocked` o aro de conquista ativa.
export const cosmicColors = {
  background: "#030417",
  card: "#141332",
  sheet: "#0D0D29",
  text: "#FAF9FF",
  muted: "#BBB6E3",
  inactive: "#9990CB",
  // Contorno de controles (campos, seletores, chips): 3:1 mínimo contra o card e o fundo (WCAG 1.4.11).
  borderControl: "#7A70B8",
  action: "#7137F5",
  actionEnd: "#703BF6",
  actionHover: "#8648FA",
  focus: "#D4A3FF",
  track: "#232052",
  progress: "#8A42FA",
  progressEnd: "#8648FA",
  unlocked: "#C47EFF",
  // Tela Inicial (tabela de tokens aprovada em docs/designs/tela-inicial-base.md, Etapa 0.2a).
  iconAccent: "#A56AF4",
  streakFlame: "#FFB52E",
  streakFlameCore: "#FFE48A",
  achievementPendingIcon: "#8C7BCB",
  achievementPendingBorder: "#7A70B8",
} as const;

// Camadas da ilustração do planeta (02-tokens.md, variante cósmica). Decorativas: não carregam texto.
export const planetColors = {
  highlight: "#EBACFF",
  light: "#BD6AFF",
  surface: "#8840E9",
  relief: "#5320B2",
  shadow: "#39149A",
  night: "#17075B",
  border: "#D08BFF",
  ring: "#A95BFA",
  ringHighlight: "#E8B5FF",
  glow: "#8236D9",
} as const;

// Gradientes da 1.2 (início → fim). O consumo depende de um componente de gradiente;
// enquanto ele não existir, os componentes usam a cor inicial sólida.
export const cosmicGradients = {
  action: [cosmicColors.action, cosmicColors.actionEnd],
  sheet: ["#0D0D29", "#08091D"],
  card: [cosmicColors.card, "#0D0E26"],
  progress: [cosmicColors.progress, cosmicColors.progressEnd],
  // 1.4: card selecionado (de cima para baixo) e preenchimento do toque longo (da esquerda para a direita).
  cardSelected: [cosmicColors.track, cosmicColors.card],
  // 1.4: card do Modo Foco na Tela Inicial (135°, o card começa aos 60%).
  focusCard: [cosmicColors.track, cosmicColors.card],
  // 1.4: trecho preenchido do anel de progresso (diagonal; a cor do meio fica aos 55%).
  progressRing: [cosmicColors.action, cosmicColors.progress, cosmicColors.focus],
  hold: ["rgba(113, 55, 245, 0.35)", "rgba(138, 66, 250, 0.55)"],
} as const;

// Onde cada gradiente da 1.4 troca de cor (de 0 a 1), quando não é só começo e fim.
export const cosmicGradientStops = {
  focusCardEnd: 0.6,
  progressRingMiddle: 0.55,
} as const;

export const cosmicBorders = {
  sheet: "#373064",
  card: "#232044",
} as const;

// Fundo das telas (#373): órbitas paradas no lugar do céu animado, que fica só na sessão de foco.
// Linhas finas (de fora para dentro: card, painel e controle tracejado), dois astros e um brilho
// suave de `color.action` no canto de cima. Decorativo: nada carrega texto nem se move.
export const orbitBackgroundTokens = {
  glow: cosmicColors.action,
  glowOpacity: 0.22,
  lineOuter: cosmicBorders.card,
  lineMiddle: cosmicBorders.sheet,
  lineInner: cosmicColors.borderControl,
  lineInnerOpacity: 0.45,
  lineInnerDash: "3 6",
  planet: cosmicColors.focus,
  moon: cosmicColors.streakFlame,
  // Os astros ficam fixos enquanto o conteúdo rola e crescem com o `slice` em telas largas: a 0,3, qualquer
  // texto que passe sobre eles mantém 4,5:1, mesmo no pico do brilho (#508).
  bodyOpacity: 0.3,
} as const;

// Moeda (02-tokens.md, "Moeda (1.4)"): a estrela que se ganha e se gasta. Decorativa: o valor fica em texto.
export const coinTokens = {
  light: cosmicColors.streakFlameCore,
  base: cosmicColors.streakFlame,
  dark: "#C98A12",
  glyph: "#3A2600",
  size: { badge: 16, text: 20, button: 20, balance: 28 },
  // A estrela gravada ocupa 60% do lado da moeda.
  glyphRatio: 0.6,
  collectedOpacity: 0.5,
  balanceHeight: 40,
} as const;

// Cores de categoria (02-tokens.md, "Cores de categoria (1.4)"): só no ícone e no fundo dele a 12%.
export const categoryColors = {
  sky: "#7DD3FC",
  orange: "#FDBA74",
  pink: "#F9A8D4",
  lime: "#BEF264",
  emerald: "#6EE7B7",
  violet: "#C4B5FD",
} as const;
export type CategoryHue = keyof typeof categoryColors;
export const CATEGORY_TINT_OPACITY = 0.12;

// Efeitos de luz (02-tokens.md, "Efeitos de luz (1.4)"), cada um só no lugar documentado.
export const effectTokens = {
  // `periodForm`/`delayForm`: reflexo mais calmo nos botões de criar e salvar dos formulários (1.4).
  shine: { peakOpacity: 0.12, widthRatio: 0.45, skewDeg: 20, period: 3600, sweep: 1260, periodForm: 6000, delayForm: 400 },
  charge: {
    stripeOpacity: 0.12,
    stripeWidth: 4,
    stripeGap: 12,
    speedSlow: 2400,
    speedMid: 1900,
    speedFast: 1400,
    auraMinOpacity: 0.15,
    auraMaxOpacity: 0.45,
    auraMinRadius: 4,
    auraMaxRadius: 14,
    coreMin: 8,
    coreMax: 12,
    corePulse: 2400,
  },
  liquid: { light: "#F1DBFF", lightOpacity: 0.55, softOpacity: 0.35, blur: 3, periodA: 3400, periodB: 4600 },
  // 1.4: brilhos da barra do Detalhe da rotina (effect.liquid.bar); o segundo começa `barLeadB` adiantado.
  liquidBar: { lightOpacity: 0.45, softOpacity: 0.3, spotA: 28, spotB: 20, blur: 4, bleed: 6, leadB: 1200 },
  // 1.4: sombra escura sob a porcentagem no meio da barra (effect.progress-label.halo).
  progressLabel: { halo: cosmicColors.background, haloRadius: 4 },
} as const;

export const accessibilityTokens = {
  target: { minSize: 48 },
  focus: { ringWidth: 2, ringOffset: 2 },
  // Escala de fonte do sistema (150%) a partir da qual linhas com vários elementos empilham, para o texto
  // quebrar entre palavras e não no meio delas (06-acessibilidade.md, Texto ampliado; #418).
  text: { largeScale: 1.5 },
} as const;

// Versão 1.2: destaque vem de superfície, borda e cor sólida; só o planeta usa brilho.
export const shadowTokens = {
  bar: "0 -8px 24px rgba(3, 4, 23, 0.6)",
  barTop: "0 8px 24px rgba(3, 4, 23, 0.6)",
  sheet: "0 -12px 32px rgba(3, 4, 23, 0.7)",
  button: "0 4px 12px rgba(3, 4, 23, 0.5)",
  modal: "0 24px 64px rgba(3, 4, 23, 0.8)",
  glowPlanet: "0 0 72px rgba(130, 54, 217, 0.55)",
  // 1.4: dock flutuante da seleção.
  dock: "0 16px 40px rgba(3, 4, 23, 0.8)",
} as const;

export const motionTokens = {
  durationShort: 100,
  durationMedium: 300,
  easingStandard: [0.2, 0, 0, 1] as const,
  scalePressed: 0.96,
  opacityPressed: 0.8,
  // Toque longo (02-tokens.md, motion.duration.hold): tempo para ativar e duração do preenchimento.
  durationHold: 500,
  // Planeta da sequência (02-tokens.md, motion.planet.*): uma volta a cada 24 s e pulso de 4 s.
  planetRotation: 24000,
  planetPulse: 4000,
  // Céu animado (#286, motion.ambient.*): estrelas que cintilam e estrelas cadentes raras.
  ambientStarCell: 36,
  ambientTwinkleMin: 2600,
  ambientTwinkleMax: 7000,
  ambientShootingEvery: 7000,
  ambientShootingDuration: 1100,
  // Anel do planeta: os aglomerados de poeira dão uma volta a cada 9 s.
  planetRingOrbit: 9000,
  // Toast de conquista (#216, motion.toast.*): tempo visível de cada aviso na fila.
  toastVisible: 4000,
  // 1.4: moedas que voam até o saldo, pulo do saldo, onda da semana e cascata da Tela Inicial.
  coinFlight: 760,
  coinFlightStagger: 70,
  coinBump: 480,
  coinBumpScale: 1.2,
  weekFloat: 3200,
  weekFloatDistance: 4,
  weekFloatStagger: 180,
  stagger: 60,
  staggerRise: 12,
  // 1.4: folha de confirmação de exclusão (modal.md). A folha sobe do rodapé; os itens entram em cascata
  // com um leve passo além do ponto final (motion.sheet.*).
  sheetEnter: 320,
  sheetItemEnter: 360,
  sheetItemEasing: [0.34, 1.3, 0.64, 1] as const,
  sheetItemScale: 0.96,
  // 1.4: modo de seleção (motion.selection.*).
  selectionHeader: 280,
  selectionHeaderDrop: 16,
  selectionDock: 320,
  selectionDockRise: 32,
  selectionPop: 280,
  selectionPopEasing: [0.34, 1.56, 0.64, 1] as const,
  selectionPopFrom: 0.4,
  selectionCard: 200,
  // 1.4: Tela Inicial (motion.pop, motion.flame.flicker, motion.ring.fill, motion.bar.fill, motion.coin.flip).
  pop: 360,
  popEasing: [0.34, 1.56, 0.64, 1] as const,
  popFrom: 0.4,
  popDelay: 200,
  popStep: 50,
  flameFlicker: 1800,
  ringFill: 800,
  barFill: 500,
  // 1.4: barra de progresso do Detalhe da rotina (motion.progress.fill).
  progressFill: 600,
  coinFlip: 700,
  // 1.4: formulários de tarefa e rotina (motion.form.*).
  formPop: 320,
  formPopFrom: 0.6,
  formTick: 240,
  formTickRise: 6,
  formRise: 240,
  formRiseDistance: 8,
  formBlock: 400,
  coinFlipScale: 1.25,
  // 1.4: desbloqueio de planeta no Cosmos (motion.unlock.*): balanço e saída do cadeado e pulo do planeta.
  unlockShakeDegrees: 14,
  unlockReleaseScale: 1.6,
  unlockPulseScale: 1.2,
  // 1.4: toast guia do Cosmos (motion.toast.guideVisible, motion.guide.*): fica mais tempo que o de
  // conquista porque traz uma demonstração em loop; cada volta da demonstração dura guideLoop.
  toastGuideVisible: 8000,
  guideLoop: 2400,
  guideTapScale: 0.85,
  // 1.4: nave alienígena de ajuda do Cosmos (motion.ship.*): descida lenta e uma volta do disco.
  shipFlight: 4000,
  shipSpin: 2400,
} as const;

export const sizeTokens = {
  progressHeight: 20,
  handle: { width: 40, height: 4 },
  strike: 2,
  achievementBadge: 60,
  // Tela Conquistas (#216): medalha da lista, medalha do detalhe e barra de progresso da meta.
  achievementBadgeList: 56,
  achievementMedal: 120,
  achievementProgressHeight: 8,
  headerHeight: 64,
  iconLg: 32,
  // Ícone central dos diálogos de confirmação e de sucesso (protótipo do Claude Design).
  dialogIcon: 96,
  // 1.4: anel de progresso do dia na Tela Inicial (diâmetro e traço).
  // 1.4: formulários (quadro do topo, chips de dia e faixa do dia).
  formTile: 88,
  formTileIcon: 44,
  dayChipWidth: 56,
  dayChipHeight: 72,
  timeBar: 24,
  timeBarInset: 3,
  progressRing: 80,
  progressRingStroke: 10,
  // #380: anel compacto dentro do card de sequência da Tela Inicial.
  progressRingCompact: 56,
  progressRingCompactStroke: 8,
  // 1.4: seleção (marca de 28 dp com ✓ de 18 dp, botões do dock e espaço no fim da lista).
  selectionMark: 28,
  selectionCheck: 18,
  dockAction: 56,
  dockClearance: 112,
} as const;

export const borderTokens = {
  widthThin: 1,
} as const;

export const sharedTokens = {
  divider: { width: 1 },
  feedback: { pressedOpacity: 0.8 },
  target: accessibilityTokens.target,
  focus: accessibilityTokens.focus,
  radius: { md: 12, lg: 16, sheet: 24, xl: 28 },
  elevation: { card: 2 },
  shadow: shadowTokens,
  motion: motionTokens,
  size: sizeTokens,
  border: borderTokens,
} as const;

function createTheme(mode: ThemeMode, cosmic = false) {
  const dark = mode === "dark";
  const color = {
    action: cosmic ? cosmicColors.action : dark ? primitives["purple-400"] : primitives["blue-600"],
    "on-action": cosmic ? cosmicColors.text : dark ? primitives["neutral-900"] : primitives["neutral-0"],
    "action-subtle": cosmic ? cosmicColors.track : dark ? primitives["purple-600"] : primitives["purple-200"],
    surface: cosmic ? cosmicColors.background : dark ? primitives["neutral-900"] : primitives["neutral-0"],
    "surface-variant": cosmic ? cosmicColors.card : dark ? primitives["neutral-900"] : primitives["neutral-100"],
    "on-surface": cosmic ? cosmicColors.text : dark ? primitives["neutral-0"] : primitives["neutral-900"],
    "on-surface-variant": cosmic ? cosmicColors.muted : dark ? primitives["neutral-200"] : primitives["neutral-600"],
    border: cosmic ? cosmicColors.focus : dark ? primitives["neutral-500"] : primitives["neutral-200"],
    // Contorno de controles que delimitam uma área de toque ou digitação (≥ 3:1, WCAG 1.4.11).
    "border-control": cosmic ? cosmicColors.borderControl : primitives["neutral-500"],
    "border-subtle": cosmic ? "rgba(250, 249, 255, 0.06)" : dark ? "rgba(255, 255, 255, 0.08)" : "rgba(27, 27, 31, 0.08)",
    scrim: "rgba(3, 4, 23, 0.72)",
    error: primitives["error-500"],
    // No tema claro, success-500 e warning-500 ficam abaixo de 3:1 sobre branco; usa as variantes 700.
    success: dark ? primitives["success-500"] : primitives["success-700"],
    warning: dark ? primitives["warning-500"] : primitives["warning-700"],
    info: primitives["info-500"],
    focus: cosmic ? cosmicColors.focus : dark ? primitives["purple-400"] : primitives["blue-600"],
  };

  return {
    color,
    divider: sharedTokens.divider,
    feedback: sharedTokens.feedback,
    space: {
      sm: primitives["space-8"],
      md: primitives["space-16"],
      lg: primitives["space-24"],
    },
    target: sharedTokens.target,
    focus: sharedTokens.focus,
    radius: sharedTokens.radius,
    elevation: sharedTokens.elevation,
    shadow: sharedTokens.shadow,
    motion: sharedTokens.motion,
    size: sharedTokens.size,
    border: sharedTokens.border,
    // Risco de tarefa ou rotina concluída (#435): 3 dp, na cor do texto principal (branco no cósmico).
    strike: { width: sharedTokens.size.strike, color: color["on-surface"] },
    primitive: primitives,
    font: {
      title: {
        fontFamily: "Roboto",
        fontSize: 24,
        fontWeight: "700",
        lineHeight: 32,
      } satisfies TextStyle,
      body: {
        fontFamily: "Roboto",
        fontSize: 16,
        fontWeight: "400",
        lineHeight: 24,
      } satisfies TextStyle,
      label: {
        fontFamily: "Roboto",
        fontSize: 14,
        fontWeight: "500",
        lineHeight: 20,
      } satisfies TextStyle,
      streak: {
        fontFamily: "Roboto",
        fontSize: 64,
        fontWeight: "700",
        lineHeight: 64,
      } satisfies TextStyle,
      brand: {
        fontFamily: "Roboto",
        fontSize: 28,
        fontWeight: "700",
        lineHeight: 36,
      } satisfies TextStyle,
      caption: {
        fontFamily: "Roboto",
        fontSize: 12,
        fontWeight: "400",
        lineHeight: 16,
      } satisfies TextStyle,
      "card-title": {
        fontFamily: "Roboto",
        fontSize: 16,
        fontWeight: "600",
        lineHeight: 24,
      } satisfies TextStyle,
      "body-sm": {
        fontFamily: "Roboto",
        fontSize: 14,
        fontWeight: "400",
        lineHeight: 20,
      } satisfies TextStyle,
      // 1.4: número de selecionadas no cabeçalho da seleção.
      count: {
        fontFamily: "Roboto",
        fontSize: 32,
        fontWeight: "700",
        lineHeight: 40,
        fontVariant: ["tabular-nums"],
      } satisfies TextStyle,
    },
    button: {
      bg: color.action,
      label: color["on-action"],
      // Desabilitado sólido só no cósmico (7,80:1); nos legados segue a lacuna do botao.md.
      bgDisabled: cosmic ? color["action-subtle"] : color.action,
      // Opacidade de controles desabilitados sem cor própria (barra contextual).
      opacityDisabled: 0.6,
      labelDisabled: cosmic ? color["on-surface-variant"] : color["on-action"],
      // 1.4: variante destrutiva, só no Excluir da folha de confirmação (botao.md). Nos legados, lacuna.
      bgDestructive: color.error,
      labelDestructive: cosmic ? color.surface : color["on-action"],
      radius: sharedTokens.radius.md,
      minHeight: sharedTokens.target.minSize,
      minWidth: sharedTokens.target.minSize,
      focusColor: color.focus,
      focusWidth: sharedTokens.focus.ringWidth,
      focusOffset: sharedTokens.focus.ringOffset,
      shadow: sharedTokens.shadow.button,
      scalePressed: sharedTokens.motion.scalePressed,
      opacityPressed: sharedTokens.motion.opacityPressed,
    },
    navbar: {
      bg: cosmic ? cosmicColors.sheet : color.surface,
      itemActive: cosmic ? color["on-surface"] : color.action,
      itemInactive: cosmic ? cosmicColors.inactive : color["on-surface"],
      indicatorBg: color["action-subtle"],
      indicatorRadius: sharedTokens.radius.lg,
      border: color["border-subtle"],
      shadow: sharedTokens.shadow.bar,
      minHeight: sharedTokens.target.minSize,
      elevation: sharedTokens.elevation.card,
      focusColor: color.focus,
      focusWidth: sharedTokens.focus.ringWidth,
      focusOffset: sharedTokens.focus.ringOffset,
      iconSize: 24,
    },
    sheet: {
      radius: sharedTokens.radius.sheet,
      handle: cosmic ? cosmicColors.inactive : color["on-surface-variant"],
      handleWidth: sharedTokens.size.handle.width,
      handleHeight: sharedTokens.size.handle.height,
      scrim: color.scrim,
      shadow: sharedTokens.shadow.sheet,
    },
    progress: {
      height: sharedTokens.size.progressHeight,
      track: color["action-subtle"],
      fill: cosmic ? cosmicColors.progress : color.action,
    },
    achievement: {
      size: sharedTokens.size.achievementBadge,
      radius: sharedTokens.radius.lg,
      unlockedBg: color["action-subtle"],
      unlockedBorder: cosmic ? cosmicColors.unlocked : color.action,
      lockedBorder: color["border-subtle"],
      listSize: sharedTokens.size.achievementBadgeList,
      medalSize: sharedTokens.size.achievementMedal,
      progressHeight: sharedTokens.size.achievementProgressHeight,
    },
  };
}

export type OrbityTheme = ReturnType<typeof createTheme> & {
  componentOverrides?: { cardSurface?: string; checkboxMark?: string; navbarBorder?: string };
};

export const themes: Record<"light" | "dark" | "cosmic", OrbityTheme> = {
  light: createTheme("light"),
  dark: createTheme("dark"),
  cosmic: {
    ...createTheme("dark", true),
    componentOverrides: {
      cardSurface: cosmicColors.card,
      checkboxMark: cosmicColors.text,
      navbarBorder: "rgba(250, 249, 255, 0.06)",
    },
  },
};
