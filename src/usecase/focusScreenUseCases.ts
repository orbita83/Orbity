import { computeRemainingMs, type FocusSession } from "@/model/entities/focusSession";
import type { IClockService } from "@/model/services/iClockService";
import type { IKeepAwakeService } from "@/model/services/iKeepAwakeService";
import type { IFocusScreenUseCases } from "@/usecase/iFocusScreenUseCases";

type SyncKeepAwakeInput = Parameters<IFocusScreenUseCases["syncKeepAwake"]>[0];
type FocusScreenVisibility = SyncKeepAwakeInput["visibility"];
type KeepAwakeSyncResult = Awaited<ReturnType<IFocusScreenUseCases["syncKeepAwake"]>>;

/**
 * Política da tela acesa do Modo Foco (ADR-0005, #335). Separada de `FocusUseCases` porque não
 * altera a sessão persistida: uma falha do recurso vira resultado de indisponibilidade, sem
 * tocar nos dados, na contagem do tempo ou nos controles da sessão.
 */
export class FocusScreenUseCases implements IFocusScreenUseCases {
  constructor(
    private readonly keepAwake: IKeepAwakeService,
    private readonly clock: IClockService,
  ) {}

  async syncKeepAwake(input: SyncKeepAwakeInput): Promise<KeepAwakeSyncResult> {
    const keepAwake = this.isEligible(input.session, input.visibility);
    return this.apply(input.ownerId, keepAwake);
  }

  releaseKeepAwake(ownerId: string): Promise<KeepAwakeSyncResult> {
    return this.apply(ownerId, false);
  }

  private isEligible(session: FocusSession | null, visibility: FocusScreenVisibility): boolean {
    if (!visibility.appActive || !visibility.screenFocused || !visibility.sessionConfirmed) {
      return false;
    }
    if (!session || session.status !== "running" || session.phase !== "focus") {
      return false;
    }
    return computeRemainingMs(session, this.clock.now()) > 0;
  }

  private async apply(ownerId: string, keepAwake: boolean): Promise<KeepAwakeSyncResult> {
    try {
      await this.keepAwake.setActive(ownerId, keepAwake);
      return { keepAwake, available: true };
    } catch {
      // KeepAwakeServiceError (ou qualquer falha inesperada): o cronômetro segue normalmente.
      return { keepAwake, available: false };
    }
  }
}
