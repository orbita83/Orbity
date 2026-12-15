export const worlds = [
  {
    id: "default-observatory",
    name: "Observatório de Índigo",
    archetype: "rocky",
    axialTilt: 0.28,
    moonCount: 1,
    auraAccent: "#818CF8",
    formationStages: [
      "Aglomeração de asteroides em órbita",
      "Núcleo de magma e crosta basáltica",
      "Atmosfera índigo e captura da lua",
      "Anel dourado e observatório completo",
    ],
  },
  {
    id: "world-lyra",
    name: "Cristais de Lyra",
    archetype: "crystal",
    axialTilt: 0.24,
    moonCount: 1,
    auraAccent: "#60A5FA",
    formationStages: [
      "Semente luminosa e fragmentos prismáticos",
      "Esfera safira com veios dourados",
      "Crescimento dos cristais e lua de quartzo",
      "Anel astrolábio e halo cristalino pleno",
    ],
  },
  {
    id: "world-cygnus",
    name: "Jardim Orbital de Cygnus",
    archetype: "garden",
    axialTilt: 0.32,
    moonCount: 1,
    auraAccent: "#34D399",
    formationStages: [
      "Poeira mineral e rochas se aglutinando",
      "Solo estável com primeiros mares",
      "Bioma esmeralda, nuvens e lua lanterna",
      "Luzes do jardim e anel orbital completo",
    ],
  },
  {
    id: "world-orion",
    name: "Farol de Orion",
    archetype: "gas",
    axialTilt: 0.38,
    moonCount: 2,
    auraAccent: "#F5C451",
    formationStages: [
      "Vórtice espiral de gás e poeira cósmica",
      "Condensação do núcleo gasoso âmbar",
      "Faixas turbulentas e anéis duplos",
      "Sistema completo com 2 luas pastoras",
    ],
  },
  {
    id: "world-vela",
    name: "Mar Sereno de Vela",
    archetype: "ocean",
    axialTilt: 0.22,
    moonCount: 2,
    auraAccent: "#38BDF8",
    formationStages: [
      "Vapor estelar e gelo condensando",
      "Oceano primitivo cobrindo o núcleo",
      "Correntes luminosas e 2 luas de maré",
      "Oceano espelhado e anel de névoa estelar",
    ],
  },
] as const;

export type FocusWorld = (typeof worlds)[number];
export type Constellation = (typeof constellations)[number];

export type CosmosPurchaseResult = {
  readonly completed: boolean;
};

export type UnlockedWorldEvent = {
  readonly world: FocusWorld;
  readonly constellationName: string;
  readonly bonus: number;
};

export const constellations = [
  {
    id: "lyra",
    name: "Lyra",
    theme: "Clareza nos Estudos",
    worldId: "world-lyra",
    bonus: 4,
    stars: [
      {
        id: "lyra-1",
        name: "Vega",
        cost: 3,
        x: 24,
        y: 30,
        reflection:
          "Começar por uma tarefa pequena já coloca sua mente em órbita.",
      },
      {
        id: "lyra-2",
        name: "Epsilon Lyrae",
        cost: 3,
        x: 42,
        y: 22,
        reflection: "Revisar um pouco hoje economiza horas de pressa amanhã.",
      },
      {
        id: "lyra-3",
        name: "Zeta Lyrae",
        cost: 4,
        x: 48,
        y: 44,
        reflection:
          "Anotar com suas próprias palavras transforma leitura em memória.",
      },
      {
        id: "lyra-4",
        name: "Sheliak",
        cost: 4,
        x: 68,
        y: 72,
        reflection:
          "Dúvidas não são atraso — são o mapa do que merece atenção.",
      },
      {
        id: "lyra-5",
        name: "Sulafat",
        cost: 5,
        x: 78,
        y: 52,
        reflection: "Clareza nasce quando você escolhe uma coisa por vez.",
      },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 2],
    ],
  },
  {
    id: "cygnus",
    name: "Cygnus",
    theme: "Ritmo Diário",
    worldId: "world-cygnus",
    bonus: 4,
    stars: [
      {
        id: "cyg-1",
        name: "Deneb",
        cost: 4,
        x: 20,
        y: 25,
        reflection:
          "Consistência gentil vence qualquer maratona de última hora.",
      },
      {
        id: "cyg-2",
        name: "Sadr",
        cost: 5,
        x: 48,
        y: 48,
        reflection: "Uma rotina curta nos dias difíceis mantém seu ritmo vivo.",
      },
      {
        id: "cyg-3",
        name: "Gienah",
        cost: 5,
        // x ≥ 37: mantém o alvo de 48 dp da estrela a 8 dp da nave de ajuda, no canto do mapa de 240 dp.
        x: 38,
        y: 74,
        reflection: "Preparar o espaço reduz o atrito antes mesmo de estudar.",
      },
      {
        id: "cyg-4",
        name: "Fawaris",
        cost: 6,
        x: 68,
        y: 26,
        reflection:
          "Celebrar pequenas entregas treina seu cérebro a gostar do processo.",
      },
      {
        id: "cyg-5",
        name: "Albireo",
        cost: 7,
        x: 82,
        y: 72,
        reflection:
          "Seu ritmo é único — compare-se apenas com seu passo de ontem.",
      },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ],
  },
  {
    id: "orion",
    name: "Orion",
    theme: "Foco Profundo",
    worldId: "world-orion",
    bonus: 5,
    stars: [
      {
        id: "ori-1",
        name: "Betelgeuse",
        cost: 5,
        x: 28,
        y: 22,
        reflection:
          "Silenciar distrações por 25 minutos vale mais que duas horas fragmentadas.",
      },
      {
        id: "ori-2",
        name: "Bellatrix",
        cost: 6,
        x: 68,
        y: 26,
        reflection: "Atenção plena é um músculo que se fortalece com leveza.",
      },
      {
        id: "ori-3",
        name: "Alnitak",
        cost: 7,
        x: 38,
        y: 50,
        reflection: "Um objetivo claro antes do cronômetro traz serenidade.",
      },
      {
        id: "ori-4",
        name: "Alnilam",
        cost: 8,
        x: 50,
        y: 48,
        reflection: "Se a mente vagar, traga-a de volta sem cobrança.",
      },
      {
        id: "ori-5",
        name: "Mintaka",
        cost: 9,
        x: 62,
        y: 46,
        reflection: "Respirar fundo entre ciclos renova a disposição.",
      },
      {
        id: "ori-6",
        name: "Rigel",
        cost: 10,
        x: 72,
        y: 78,
        reflection: "Grandes projetos são apenas pequenas órbitas somadas.",
      },
    ],
    edges: [
      [0, 2],
      [1, 4],
      [2, 3],
      [3, 4],
      [4, 5],
      [0, 1],
    ],
  },
  {
    id: "vela",
    name: "Vela",
    theme: "Equilíbrio e Calma",
    worldId: "world-vela",
    bonus: 4,
    stars: [
      {
        id: "vel-1",
        name: "Suhail",
        cost: 9,
        x: 24,
        y: 38,
        reflection:
          "Descansar não interrompe o progresso — consolida o que você aprendeu.",
      },
      {
        id: "vel-2",
        name: "Alsephina",
        cost: 11,
        x: 52,
        y: 26,
        reflection: "Água, sono e pausas são parte do plano de estudos.",
      },
      {
        id: "vel-3",
        name: "Markeb",
        cost: 13,
        x: 76,
        y: 46,
        reflection: "Dias mais leves também contam na sua trajetória.",
      },
      {
        id: "vel-4",
        name: "Regor",
        cost: 15,
        x: 54,
        y: 74,
        reflection: "Você não precisa fazer tudo hoje para avançar de verdade.",
      },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
  },
] as const;

export type CosmosSnapshot = {
  balance: number;
  lit: readonly string[];
  equipped: string;
};

/** Constelação em andamento no Cosmos: quantas estrelas dela já estão acesas e o planeta que ela libera. */
export type ConstellationProgress = {
  readonly name: string;
  readonly lit: number;
  readonly total: number;
  readonly worldName: string;
};

/** Primeira constelação ainda incompleta, ou a última quando todas estão completas. */
export function currentConstellationProgress(lit: readonly string[]): ConstellationProgress {
  const litSet = new Set(lit);
  const current =
    constellations.find((item) => item.stars.some((star) => !litSet.has(star.id))) ??
    constellations[constellations.length - 1];
  return {
    name: current.name,
    lit: current.stars.filter((star) => litSet.has(star.id)).length,
    total: current.stars.length,
    worldName: worlds.find((world) => world.id === current.worldId)?.name ?? "",
  };
}

/** Nome do planeta equipado; um id desconhecido volta ao planeta inicial. */
export function equippedWorldName(worldId: string): string {
  return (worlds.find((world) => world.id === worldId) ?? worlds[0]).name;
}
