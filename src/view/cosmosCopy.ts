import type { CosmosNode } from "./cosmosGraph";

/**
 * Textos da tela Cosmos (protótipo do Claude Design, tela 4). O nome e a curiosidade de cada estrela são
 * apresentação: saem de um catálogo fixo, atribuído pela ordem em que a estrela foi conquistada.
 * Nenhum texto pode ter termo punitivo (design-system/01-principios.md).
 */
export const COSMOS_COPY = {
  title: "Cosmos",
  subtitle: "Seu esforço, suas estrelas",
  total: "{count} estrelas",
  totalOne: "1 estrela",
  viewLabel: "Forma de ver as estrelas",
  viewGraph: "Constelação",
  viewList: "Lista",
  graphLabel: "Constelação: grafo com as suas estrelas. Arraste o fundo para mover e uma estrela para soltá-la.",
  hint: "Toque numa estrela · arraste para explorar",
  legendStreak: "Sequência",
  legendAchievement: "Conquista",
  zoomIn: "Aproximar",
  zoomOut: "Afastar",
  recenter: "Centralizar a constelação",
  closeDetail: "Fechar detalhes da estrela",
  seeInGraph: "Ver na constelação",
  loading: "Carregando suas estrelas…",
  empty: "Sua primeira estrela chega com o primeiro dia de estudo.",
  emptyHint: "Conclua uma tarefa ou rotina para começar a sua constelação.",
  error: "Não conseguimos carregar suas estrelas agora.",
  errorSchema: "Atualize o Orbity para ver seus dados.",
  retry: "Tentar de novo",
  originStreak: "Estrela de sequência · {day}º dia · {date}",
  originAchievement: "Estrela de conquista · {date}",
} as const;

type StarEntry = readonly [name: string, fact: string];

export const STAR_CATALOG: readonly StarEntry[] = [
  ["Sirius", "É a estrela mais brilhante do céu noturno, a cerca de 8,6 anos-luz da Terra."],
  ["Canopus", "É a segunda mais brilhante do céu, e sondas espaciais já a usaram como referência para se orientar."],
  ["Arcturus", "Gigante laranja, é a estrela mais brilhante do hemisfério celeste norte."],
  ["Vega", "Foi a estrela polar há cerca de 12 mil anos e deve voltar a ser por volta do ano 13.700."],
  ["Capella", "Parece uma só, mas são dois pares de estrelas orbitando juntos."],
  ["Rigel", "Supergigante azul de Órion, dezenas de milhares de vezes mais luminosa que o Sol."],
  ["Procyon", "O nome quer dizer “antes do cão”: ela nasce no céu pouco antes de Sirius."],
  ["Achernar", "Gira tão rápido que é uma das estrelas mais achatadas que se conhece."],
  ["Betelgeuse", "Supergigante vermelha: no lugar do Sol, ela engoliria a órbita de Marte."],
  ["Altair", "Gira tão depressa que um dia nela dura cerca de 9 horas."],
  ["Aldebaran", "É o “olho do touro” na constelação de Touro."],
  ["Antares", "O nome significa “rival de Marte”, por causa da cor avermelhada."],
  ["Spica", "Na verdade é um par de estrelas que dá uma volta uma na outra em cerca de 4 dias."],
  ["Pollux", "Tem um planeta confirmado ao seu redor, chamado Thestias."],
  ["Fomalhaut", "É cercada por um grande anel de poeira, parecido com o Cinturão de Kuiper."],
  ["Deneb", "Está entre as estrelas mais distantes que dá para ver a olho nu."],
  ["Regulus", "É o “coração do leão”, a estrela mais brilhante de Leão."],
  ["Polaris", "Fica quase em cima do polo norte celeste, por isso parece não se mexer no céu."],
  ["Castor", "Parece uma estrela, mas é um sistema com seis estrelas."],
  ["Bellatrix", "O nome quer dizer “a guerreira”; ela marca um dos ombros de Órion."],
  ["Alnilam", "É a estrela do meio das Três Marias, no cinturão de Órion."],
  ["Acrux", "É a estrela mais brilhante do Cruzeiro do Sul."],
  ["Mimosa", "É a segunda estrela mais brilhante do Cruzeiro do Sul."],
  ["Shaula", "O nome significa “o ferrão”: ela fica na cauda do Escorpião."],
];

const ROMAN = ["", " II", " III", " IV", " V", " VI", " VII", " VIII", " IX", " X"];

/** Nome da estrela: o catálogo se repete com numeral romano depois da 24ª (ex.: "Sirius II"). */
export function starName(order: number): string {
  const lap = Math.floor(order / STAR_CATALOG.length);
  const suffix = lap < ROMAN.length ? ROMAN[lap] : ` ${lap + 1}`;
  return `${STAR_CATALOG[order % STAR_CATALOG.length][0]}${suffix}`;
}

export function starFact(order: number): string {
  return STAR_CATALOG[order % STAR_CATALOG.length][1];
}

/** "AAAA-MM-DD" → "dd/mm/aaaa". */
export function formatStarDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

export function starOrigin(node: Pick<CosmosNode, "kind" | "dayInRun" | "earnedDate">): string {
  const date = formatStarDate(node.earnedDate);
  return node.kind === "achievement"
    ? COSMOS_COPY.originAchievement.replace("{date}", date)
    : COSMOS_COPY.originStreak.replace("{day}", String(node.dayInRun)).replace("{date}", date);
}

export function totalLabel(count: number): string {
  return count === 1 ? COSMOS_COPY.totalOne : COSMOS_COPY.total.replace("{count}", String(count));
}

/** Nome acessível do nó e do item da lista: "Nome, origem". */
export function starAccessibilityLabel(node: Pick<CosmosNode, "order" | "kind" | "dayInRun" | "earnedDate">): string {
  return `${starName(node.order)}, ${starOrigin(node).toLowerCase()}`;
}
