/**
 * Nome da moeda do app (#454): "poeira estelar" é o que se ganha, se coleta e se gasta. "Estrela" fica
 * só para as estrelas das constelações, acesas com ela no Cosmos (design-system/04-componentes/moeda.md).
 */
export const STARDUST_NAME = "Poeira estelar";

/** "2 de poeira estelar". Não flexiona: vale para qualquer quantidade. */
export const formatStardust = (amount: number): string => `${amount} de poeira estelar`;

/** Saldo com o nome na frente: "Poeira estelar: 7". */
export const formatStardustBalance = (balance: number): string => `${STARDUST_NAME}: ${balance}`;
