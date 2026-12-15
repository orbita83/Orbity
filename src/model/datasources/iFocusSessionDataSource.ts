import type { FocusSession, FocusTargetKind } from "@/model/entities/focusSession";

export type FocusCompletionStats = {
  readonly completedSessions: number;
  readonly maxFocusCycles: number;
};

/** Persistência da sessão ativa e do histórico recente do Modo Foco (issue #217). */
export interface IFocusSessionDataSource {
  /** Retorna a sessão atualmente ativa (`running` ou `paused`), ou `null` se não houver. */
  getActive(): Promise<FocusSession | null>;
  /** Retorna a sessão encerrada mais recente para o card Última sessão da Tela Inicial. */
  getLatestEnded(): Promise<FocusSession | null>;
  /**
   * Sessões encerradas com pelo menos um ciclo de foco inteiro e o maior número de ciclos numa
   * mesma sessão (conquistas.md D11 e D14).
   */
  getCompletionStats(): Promise<FocusCompletionStats>;
  /** Soma dos milissegundos focados nas sessões encerradas, para o tempo de estudo do Perfil (#540). */
  getEndedFocusedMs(): Promise<number>;
  /**
   * Insere ou atualiza o estado de uma sessão de foco. Uma sessão encerrada não reabre: gravar `running` ou
   * `paused` sobre ela é ignorado, para uma pausa atrasada não desfazer o encerramento (EC-0008, #433).
   * Retorna `false` quando a gravação foi descartada por isso.
   */
  save(session: FocusSession): Promise<boolean>;
  /**
   * EC-0008: encerra qualquer sessão ativa vinculada à tarefa ou rotina removida, retornando
   * `true` caso alguma sessão ativa tenha sido encerrada.
   */
  endActiveByTarget(targetKind: FocusTargetKind, targetId: string, nowIso: string): Promise<boolean>;
}
