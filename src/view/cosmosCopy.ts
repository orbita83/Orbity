/** Textos do Cosmos. Na tela, o mínimo; os detalhes ficam nos rótulos acessíveis. */
export const COSMOS_COPY = {
  hint: "Toque numa estrela",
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
};

const stars = (n: number) => (n === 1 ? "1 estrela" : `${n} estrelas`);

export const cosmosA11y = {
  progress: (lit: number, total: number, planet: string) =>
    `${lit} de ${total} estrelas acesas para liberar ${planet}`,
  star: (name: string, lit: boolean, cost: number) =>
    lit ? `${name}, acesa` : `${name}, apagada, custa ${stars(cost)}`,
  light: (name: string, cost: number) => `Acender ${name} por ${stars(cost)}`,
  missing: (name: string, missing: number) => `Faltam ${stars(missing)} para acender ${name}`,
  bonus: (bonus: number) => `Bônus ao completar: ${stars(bonus)}`,
  skyConstellation: (name: string, planet: string | undefined) => `${name}, ${planet}, completa`,
};
