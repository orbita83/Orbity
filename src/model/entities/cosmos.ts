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
      "Anel de faixas lilás e halo cristalino pleno",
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
      "Luzes do jardim e anel de faixas verdes",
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
  {
    id: "world-cassiopeia",
    name: "Sistema Solar de Cassiopeia",
    archetype: "solarSystem",
    axialTilt: 0.35,
    moonCount: 0,
    auraAccent: "#FB923C",
    formationStages: [
      "Disco de poeira e gás em rotação",
      "Ignição da estrela central",
      "Planetas condensando em suas órbitas",
      "Cinturão de asteroides e cometa em órbita",
    ],
  },
  {
    id: "world-taurus",
    name: "Pulsar de Touro",
    archetype: "neutronStar",
    axialTilt: 0.3,
    moonCount: 0,
    auraAccent: "#22D3EE",
    formationStages: [
      "Nebulosa remanescente em expansão",
      "Núcleo ultradenso de nêutrons",
      "Campo magnético e linhas de força",
      "Feixes do pulsar varrendo o céu",
    ],
  },
  {
    id: "world-sagittarius",
    name: "Abismo de Sagitário",
    archetype: "blackHole",
    axialTilt: 0.2,
    moonCount: 0,
    auraAccent: "#F59E0B",
    formationStages: [
      "Estrela massiva com poeira em espiral",
      "Colapso até o horizonte de eventos",
      "Disco de acreção incandescente",
      "Lente gravitacional e jatos nos polos",
    ],
  },
  {
    id: "world-carina",
    name: "Hipernova de Carina",
    archetype: "hypernova",
    axialTilt: 0.1,
    moonCount: 0,
    auraAccent: "#F472B6",
    formationStages: [
      "Hipergigante vermelha inchando",
      "Núcleo em contração",
      "Explosão e onda de choque",
      "Nebulosa bipolar e jatos de raios gama",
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
  {
    id: "cassiopeia",
    name: "Cassiopeia",
    theme: "Organização",
    worldId: "world-cassiopeia",
    bonus: 5,
    stars: [
      {
        id: "cas-1",
        name: "Caph",
        cost: 12,
        x: 16,
        y: 34,
        reflection: "Um lugar para cada coisa libera espaço na cabeça para aprender.",
      },
      {
        id: "cas-2",
        name: "Schedar",
        cost: 13,
        x: 34,
        y: 62,
        reflection: "Listar o que falta é o primeiro passo para diminuir o peso.",
      },
      {
        id: "cas-3",
        name: "Gamma Cassiopeiae",
        cost: 14,
        x: 52,
        y: 36,
        reflection: "Dividir o conteúdo em blocos faz a montanha caber no dia.",
      },
      {
        id: "cas-4",
        name: "Ruchbah",
        cost: 15,
        x: 68,
        y: 64,
        reflection: "Arrumar a mesa por um minuto já ajuda a começar.",
      },
      {
        id: "cas-5",
        name: "Segin",
        cost: 16,
        x: 84,
        y: 30,
        reflection: "Um plano flexível aguenta melhor os imprevistos do que um plano perfeito.",
      },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    id: "taurus",
    name: "Touro",
    theme: "Persistência",
    worldId: "world-taurus",
    bonus: 5,
    stars: [
      {
        id: "tau-1",
        name: "Aldebaran",
        cost: 14,
        x: 46,
        y: 66,
        reflection: "Voltar amanhã é mais importante do que render muito hoje.",
      },
      {
        id: "tau-2",
        name: "Ain",
        cost: 15,
        x: 50,
        y: 38,
        reflection: "Um passo pequeno repetido vence o impulso que se apaga.",
      },
      {
        id: "tau-3",
        name: "Prima Hyadum",
        cost: 16,
        x: 22,
        y: 46,
        reflection: "Errar de novo faz parte de aprender; o que importa é seguir tentando.",
      },
      {
        id: "tau-4",
        name: "Elnath",
        cost: 17,
        x: 82,
        y: 18,
        reflection: "Quando o ritmo cair, diminua o tamanho da tarefa, não a vontade.",
      },
      {
        id: "tau-5",
        name: "Tianguan",
        cost: 18,
        x: 84,
        y: 50,
        reflection: "O esforço de hoje se acumula, mesmo quando você ainda não o vê.",
      },
      {
        id: "tau-6",
        name: "Alcyone",
        cost: 19,
        x: 18,
        y: 18,
        reflection: "Um pulso constante, todo dia, vale mais do que uma explosão rara.",
      },
    ],
    edges: [
      [2, 0],
      [2, 1],
      [1, 3],
      [0, 4],
      [2, 5],
    ],
  },
  {
    id: "sagittarius",
    name: "Sagitário",
    theme: "Concentração",
    worldId: "world-sagittarius",
    bonus: 6,
    stars: [
      {
        id: "sgr-1",
        name: "Kaus Australis",
        cost: 16,
        x: 40,
        y: 74,
        reflection: "O que é essencial puxa sua atenção; deixe o resto orbitar.",
      },
      {
        id: "sgr-2",
        name: "Kaus Media",
        cost: 17,
        x: 38,
        y: 48,
        reflection: "Fechar abas e avisos por alguns minutos traz a mente de volta.",
      },
      {
        id: "sgr-3",
        name: "Kaus Borealis",
        cost: 19,
        x: 44,
        y: 24,
        reflection: "Foque numa pergunta de cada vez e a resposta aparece.",
      },
      {
        id: "sgr-4",
        name: "Ascella",
        cost: 20,
        x: 66,
        y: 70,
        reflection: "A atenção profunda cresce com treino, sem pressa.",
      },
      {
        id: "sgr-5",
        name: "Nunki",
        cost: 22,
        x: 78,
        y: 40,
        reflection: "Anote o que distraiu e volte: resolver depois também é uma escolha.",
      },
      {
        id: "sgr-6",
        name: "Alnasl",
        cost: 24,
        x: 14,
        y: 62,
        reflection: "No centro de tudo há uma tarefa que importa agora.",
      },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 4],
      [4, 3],
      [3, 0],
      [1, 5],
    ],
  },
  {
    id: "carina",
    name: "Carina",
    theme: "Superação",
    worldId: "world-carina",
    bonus: 6,
    stars: [
      {
        id: "car-1",
        name: "Canopus",
        cost: 22,
        x: 22,
        y: 30,
        reflection: "Dias difíceis também ensinam a navegar.",
      },
      {
        id: "car-2",
        name: "Miaplacidus",
        cost: 24,
        x: 56,
        y: 72,
        reflection: "Pedir ajuda é uma forma corajosa de avançar.",
      },
      {
        id: "car-3",
        name: "Avior",
        cost: 26,
        x: 80,
        y: 50,
        reflection: "Cada desafio vencido aumenta o que você consegue enfrentar.",
      },
      {
        id: "car-4",
        name: "Aspidiske",
        cost: 28,
        x: 46,
        y: 44,
        reflection: "Pausar e recomeçar mostra força, não fraqueza.",
      },
      {
        id: "car-5",
        name: "Eta Carinae",
        cost: 30,
        x: 84,
        y: 24,
        reflection: "Grandes viradas começam numa noite de descanso e numa nova tentativa.",
      },
    ],
    edges: [
      [0, 3],
      [3, 1],
      [1, 2],
      [3, 2],
      [2, 4],
    ],
  },
] as const;

export type CosmosSnapshot = {
  balance: number;
  lit: readonly string[];
  equipped: string;
  /** Fim da visualização liberada por código (ISO-8601); só presente enquanto ela está ativa. */
  previewUntil?: string | null;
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
