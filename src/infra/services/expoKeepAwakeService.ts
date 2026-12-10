import type * as ExpoKeepAwake from "expo-keep-awake";
import { KeepAwakeServiceError } from "@/model/errors";
import type { IKeepAwakeService } from "@/model/services/iKeepAwakeService";

type KeepAwakeModule = Pick<typeof ExpoKeepAwake, "activateKeepAwakeAsync" | "deactivateKeepAwake">;

const TAG_PREFIX = "orbity-keep-awake:";

const loadKeepAwakeModule = (): KeepAwakeModule => {
  // Sob demanda: importar o container não carrega o módulo nativo nem ativa o recurso.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("expo-keep-awake") as KeepAwakeModule;
};

/**
 * Único ponto do app que usa o `expo-keep-awake` (ADR-0005, #335).
 *
 * - Guarda a intenção de cada consumidor antes de qualquer operação nativa, e cada chamada
 *   reconcilia o sistema com a intenção vigente no momento em que é executada.
 * - As operações nativas passam por uma fila única da instância: uma ativação que termina tarde é
 *   seguida pela liberação pedida depois dela, e nunca há duas operações nativas ao mesmo tempo.
 * - Cada consumidor usa a sua tag (nunca a tag padrão do SDK) e só a sua tag é liberada.
 * - Uma liberação que falha deixa a tag numa lista de pendências da instância, que sobrevive ao
 *   consumidor. Antes da próxima ativação, de qualquer consumidor, essas tags são liberadas; se a
 *   liberação falhar de novo, a ativação não acontece e a pendência continua para a próxima tentativa.
 * - Falhas do SDK viram `KeepAwakeServiceError`.
 */
export class ExpoKeepAwakeService implements IKeepAwakeService {
  /** Consumidores que pediram a tela acesa. Quem não está aqui quer a tela liberada. */
  private readonly wanted = new Set<string>();
  /** Tags com ativação confirmada pelo sistema e ainda não liberadas. */
  private readonly acquired = new Set<string>();
  /** Tags cuja liberação falhou: o estado no sistema é incerto. Chave: tag; valor: consumidor. */
  private readonly pendingRelease = new Map<string, string>();
  private queue: Promise<void> = Promise.resolve();
  private module: KeepAwakeModule | null = null;

  constructor(private readonly loadModule: () => KeepAwakeModule = loadKeepAwakeModule) {}

  setActive(ownerId: string, active: boolean): Promise<void> {
    if (active) {
      this.wanted.add(ownerId);
    } else {
      this.wanted.delete(ownerId);
    }
    const run = this.queue.then(() => this.reconcile(ownerId));
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async reconcile(ownerId: string): Promise<void> {
    const tag = TAG_PREFIX + ownerId;
    if (this.wanted.has(ownerId)) {
      await this.acquire(ownerId, tag);
    } else {
      await this.release(ownerId, tag);
    }
  }

  private async acquire(ownerId: string, tag: string): Promise<void> {
    // A limpeza ignora a tag do próprio consumidor, que continua pendente até a reativação dar certo.
    await this.flushPendingReleases();
    if (this.acquired.has(tag)) {
      return;
    }
    // A limpeza pode ter esperado o sistema: só ativa se a intenção ainda for manter a tela acesa.
    if (!this.wanted.has(ownerId)) {
      return;
    }
    try {
      await this.native().activateKeepAwakeAsync(tag);
    } catch {
      throw new KeepAwakeServiceError();
    }
    this.pendingRelease.delete(tag);
    this.acquired.add(tag);
  }

  private async release(ownerId: string, tag: string): Promise<void> {
    if (!this.acquired.has(tag) && !this.pendingRelease.has(tag)) {
      return;
    }
    this.acquired.delete(tag);
    try {
      await this.native().deactivateKeepAwake(tag);
    } catch {
      this.pendingRelease.set(tag, ownerId);
      throw new KeepAwakeServiceError();
    }
    this.pendingRelease.delete(tag);
  }

  /** Libera as tags pendentes de consumidores que não querem mais a tela acesa. */
  private async flushPendingReleases(): Promise<void> {
    let failed = false;
    for (const [tag, ownerId] of [...this.pendingRelease]) {
      if (this.wanted.has(ownerId)) {
        continue;
      }
      try {
        await this.native().deactivateKeepAwake(tag);
        this.pendingRelease.delete(tag);
      } catch {
        failed = true;
      }
    }
    if (failed) {
      throw new KeepAwakeServiceError();
    }
  }

  private native(): KeepAwakeModule {
    if (!this.module) {
      try {
        this.module = this.loadModule();
      } catch {
        throw new KeepAwakeServiceError();
      }
    }
    return this.module;
  }
}
