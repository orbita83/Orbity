import { formatStardust } from "./stardustCopy";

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

export const cosmosA11y = {
  progress: (lit: number, total: number, planet: string) =>
    `${lit} de ${total} estrelas acesas para liberar ${planet}`,
  star: (name: string, lit: boolean, cost: number) =>
    lit ? `${name}, acesa` : `${name}, apagada, custa ${formatStardust(cost)}`,
  light: (name: string, cost: number) => `Acender ${formatStardust(cost)} em ${name}`,
  missing: (name: string, missing: number) => `Faltam ${formatStardust(missing)} para acender ${name}`,
  bonus: (bonus: number) => `Bônus ao completar: ${formatStardust(bonus)}`,
  skyConstellation: (name: string, planet: string | undefined) => `${name}, ${planet}, completa`,
};
