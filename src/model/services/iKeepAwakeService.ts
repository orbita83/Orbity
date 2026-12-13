/**
 * Mantém a tela do aparelho acesa enquanto algum consumidor pedir (ADR-0005, #335).
 *
 * Cada consumidor é identificado por `ownerId` e recebe uma tag própria: liberar um consumidor
 * nunca libera a tela pedida por outro. Chamadas repetidas com a mesma intenção são idempotentes.
 * O recurso não acorda a tela, não impede o bloqueio manual e não altera configurações do aparelho.
 */
export interface IKeepAwakeService {
  /**
   * Registra a intenção do consumidor (`true` mantém a tela acesa; `false` libera) e aplica no sistema.
   * A intenção mais recente vence: uma ativação que termina depois de um pedido de liberação é desfeita.
   *
   * @throws {KeepAwakeServiceError} Quando o sistema não confirma a ativação ou a liberação.
   */
  setActive(ownerId: string, active: boolean): Promise<void>;
}
