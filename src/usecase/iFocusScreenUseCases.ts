import type { FocusSession } from "@/model/entities/focusSession";

/** O que a tela do Modo Foco sabe sobre a própria visibilidade (ADR-0005). */
export type FocusScreenVisibility = {
  /** O app está em primeiro plano (`AppState` `active`). */
  readonly appActive: boolean;
  /** A rota do Modo Foco está em foco no navegador. */
  readonly screenFocused: boolean;
  /** A sessão atual foi confirmada por um carregamento feito depois da última volta à tela. */
  readonly sessionConfirmed: boolean;
};

/**
 * Resultado de uma sincronização da tela acesa. Nunca é uma exceção: a falha do recurso não
 * interrompe a sessão de foco.
 * - `keepAwake`: a política pediu a tela acesa (`true`) ou liberada (`false`);
 * - `available`: o sistema confirmou o pedido.
 */
export type KeepAwakeSyncResult = {
  readonly keepAwake: boolean;
  readonly available: boolean;
};

/**
 * Casos de uso da tela do Modo Foco que não alteram a sessão persistida (ADR-0005, #335).
 * Hoje: manter a tela acesa só durante o estudo ativo e visível.
 */
export interface IFocusScreenUseCases {
  /**
   * Mantém a tela acesa para o consumidor quando o app está ativo, a rota está visível, a sessão
   * confirmada está em execução na fase de estudo e ainda há tempo restante pelo relógio atual.
   * Em qualquer outro caso, libera a tela do consumidor. Nunca rejeita.
   */
  syncKeepAwake(input: {
    readonly ownerId: string;
    readonly session: FocusSession | null;
    readonly visibility: FocusScreenVisibility;
  }): Promise<KeepAwakeSyncResult>;
  /** Libera a tela do consumidor sem condições, para a limpeza ao desmontar. Nunca rejeita. */
  releaseKeepAwake(ownerId: string): Promise<KeepAwakeSyncResult>;
}
