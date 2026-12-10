import { ExpoKeepAwakeService } from "@/infra/services/expoKeepAwakeService";
import { KeepAwakeServiceError } from "@/model/errors";

type Deferred = { promise: Promise<void>; resolve: () => void; reject: (error: unknown) => void };

const deferred = (): Deferred => {
  let resolve!: () => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const createModule = () => {
  const calls: string[] = [];
  const keepAwake = {
    activateKeepAwakeAsync: jest.fn(async (tag?: string) => {
      calls.push(`activate:${tag}`);
    }),
    deactivateKeepAwake: jest.fn(async (tag?: string) => {
      calls.push(`deactivate:${tag}`);
    }),
  };
  return { keepAwake, calls, load: () => keepAwake };
};

const tagOf = (ownerId: string) => `orbity-keep-awake:${ownerId}`;

describe("ExpoKeepAwakeService (ADR-0005)", () => {
  it("não carrega o módulo nativo ao ser criado", () => {
    const load = jest.fn();
    new ExpoKeepAwakeService(load);
    expect(load).not.toHaveBeenCalled();
  });

  it("ativa e libera a tag própria do consumidor, nunca a tag padrão do SDK", async () => {
    const { keepAwake, calls, load } = createModule();
    const service = new ExpoKeepAwakeService(load);

    await service.setActive("a", true);
    await service.setActive("a", false);

    expect(calls).toEqual([`activate:${tagOf("a")}`, `deactivate:${tagOf("a")}`]);
    expect(keepAwake.activateKeepAwakeAsync).not.toHaveBeenCalledWith(undefined);
  });

  it("é idempotente: pedidos repetidos com a mesma intenção não repetem operações nativas", async () => {
    const { calls, load } = createModule();
    const service = new ExpoKeepAwakeService(load);

    await service.setActive("a", false);
    await service.setActive("a", true);
    await service.setActive("a", true);
    await service.setActive("a", false);
    await service.setActive("a", false);

    expect(calls).toEqual([`activate:${tagOf("a")}`, `deactivate:${tagOf("a")}`]);
  });

  it("libera a tag quando a ativação termina depois de um pedido de liberação", async () => {
    const { keepAwake, calls, load } = createModule();
    const activation = deferred();
    const started = deferred();
    keepAwake.activateKeepAwakeAsync.mockImplementationOnce(async (tag?: string) => {
      started.resolve();
      await activation.promise;
      calls.push(`activate:${tag}`);
    });
    const service = new ExpoKeepAwakeService(load);

    const activating = service.setActive("a", true);
    await started.promise;
    const releasing = service.setActive("a", false);
    expect(keepAwake.deactivateKeepAwake).not.toHaveBeenCalled();

    activation.resolve();
    await Promise.all([activating, releasing]);

    expect(calls).toEqual([`activate:${tagOf("a")}`, `deactivate:${tagOf("a")}`]);
  });

  it("não ativa quando a liberação chega antes de a fila executar a ativação", async () => {
    const { keepAwake, calls, load } = createModule();
    const slow = deferred();
    keepAwake.activateKeepAwakeAsync.mockImplementationOnce(async (tag?: string) => {
      await slow.promise;
      calls.push(`activate:${tag}`);
    });
    const service = new ExpoKeepAwakeService(load);

    const first = service.setActive("other", true);
    const activating = service.setActive("a", true);
    const releasing = service.setActive("a", false);
    slow.resolve();
    await Promise.all([first, activating, releasing]);

    expect(calls).toEqual([`activate:${tagOf("other")}`]);
  });

  it("a liberação de um consumidor não altera a tag de outro consumidor sobreposto", async () => {
    const { calls, load } = createModule();
    const service = new ExpoKeepAwakeService(load);

    await service.setActive("old", true);
    await service.setActive("new", true);
    await service.setActive("old", false);
    await service.setActive("old", false);

    expect(calls).toEqual([
      `activate:${tagOf("old")}`,
      `activate:${tagOf("new")}`,
      `deactivate:${tagOf("old")}`,
    ]);
  });

  it("converte falha de ativação em KeepAwakeServiceError e tenta de novo no próximo pedido", async () => {
    const { keepAwake, load } = createModule();
    keepAwake.activateKeepAwakeAsync.mockRejectedValueOnce(new Error("sem activity"));
    const service = new ExpoKeepAwakeService(load);

    await expect(service.setActive("a", true)).rejects.toBeInstanceOf(KeepAwakeServiceError);
    await expect(service.setActive("a", true)).resolves.toBeUndefined();
    expect(keepAwake.activateKeepAwakeAsync).toHaveBeenCalledTimes(2);
  });

  it("converte falha ao carregar o módulo nativo em KeepAwakeServiceError", async () => {
    const service = new ExpoKeepAwakeService(() => {
      throw new Error("módulo ausente");
    });

    await expect(service.setActive("a", true)).rejects.toBeInstanceOf(KeepAwakeServiceError);
  });

  it("uma falha não trava a fila para os pedidos seguintes", async () => {
    const { keepAwake, calls, load } = createModule();
    keepAwake.activateKeepAwakeAsync.mockRejectedValueOnce(new Error("falha"));
    const service = new ExpoKeepAwakeService(load);

    const failing = service.setActive("a", true);
    const next = service.setActive("b", true);

    await expect(failing).rejects.toBeInstanceOf(KeepAwakeServiceError);
    await expect(next).resolves.toBeUndefined();
    expect(calls).toEqual([`activate:${tagOf("b")}`]);
  });

  it("guarda a liberação que falhou e a refaz antes da próxima ativação de outro consumidor", async () => {
    const { keepAwake, calls, load } = createModule();
    const service = new ExpoKeepAwakeService(load);
    await service.setActive("a", true);
    keepAwake.deactivateKeepAwake.mockRejectedValueOnce(new Error("sem activity"));

    await expect(service.setActive("a", false)).rejects.toBeInstanceOf(KeepAwakeServiceError);
    await service.setActive("b", true);

    expect(calls).toEqual([
      `activate:${tagOf("a")}`,
      `deactivate:${tagOf("a")}`,
      `activate:${tagOf("b")}`,
    ]);
  });

  it("se a liberação pendente falhar de novo, não ativa o novo consumidor e mantém a pendência", async () => {
    const { keepAwake, calls, load } = createModule();
    const service = new ExpoKeepAwakeService(load);
    await service.setActive("a", true);
    keepAwake.deactivateKeepAwake.mockRejectedValueOnce(new Error("falha 1"));
    await expect(service.setActive("a", false)).rejects.toBeInstanceOf(KeepAwakeServiceError);

    keepAwake.deactivateKeepAwake.mockRejectedValueOnce(new Error("falha 2"));
    await expect(service.setActive("b", true)).rejects.toBeInstanceOf(KeepAwakeServiceError);
    expect(keepAwake.activateKeepAwakeAsync).not.toHaveBeenCalledWith(tagOf("b"));

    await service.setActive("b", true);
    expect(calls).toEqual([
      `activate:${tagOf("a")}`,
      `deactivate:${tagOf("a")}`,
      `activate:${tagOf("b")}`,
    ]);
  });

  it("a recuperação de pendências não libera a tag de um consumidor que ainda quer a tela acesa", async () => {
    const { keepAwake, calls, load } = createModule();
    const service = new ExpoKeepAwakeService(load);
    await service.setActive("a", true);
    keepAwake.deactivateKeepAwake.mockRejectedValueOnce(new Error("falha"));
    await expect(service.setActive("a", false)).rejects.toBeInstanceOf(KeepAwakeServiceError);

    await service.setActive("a", true);
    await service.setActive("b", true);

    expect(calls).toEqual([
      `activate:${tagOf("a")}`,
      `activate:${tagOf("a")}`,
      `activate:${tagOf("b")}`,
    ]);
  });

  it("uma liberação repetida depois de falha tenta liberar a mesma tag de novo", async () => {
    const { keepAwake, calls, load } = createModule();
    const service = new ExpoKeepAwakeService(load);
    await service.setActive("a", true);
    keepAwake.deactivateKeepAwake.mockRejectedValueOnce(new Error("falha"));
    await expect(service.setActive("a", false)).rejects.toBeInstanceOf(KeepAwakeServiceError);

    await service.setActive("a", false);
    await service.setActive("b", true);

    expect(calls).toEqual([
      `activate:${tagOf("a")}`,
      `deactivate:${tagOf("a")}`,
      `activate:${tagOf("b")}`,
    ]);
  });
  it("mantém a pendência da própria tag quando a reativação falha, e a próxima liberação tenta de novo", async () => {
    const { keepAwake, calls, load } = createModule();
    const service = new ExpoKeepAwakeService(load);
    await service.setActive("a", true);
    keepAwake.deactivateKeepAwake.mockRejectedValueOnce(new Error("falha na liberação"));
    await expect(service.setActive("a", false)).rejects.toBeInstanceOf(KeepAwakeServiceError);

    keepAwake.activateKeepAwakeAsync.mockRejectedValueOnce(new Error("falha na reativação"));
    await expect(service.setActive("a", true)).rejects.toBeInstanceOf(KeepAwakeServiceError);

    await service.setActive("a", false);
    expect(calls).toEqual([
      `activate:${tagOf("a")}`,
      `deactivate:${tagOf("a")}`,
    ]);
  });

  it("não inicia a ativação quando a intenção muda enquanto espera a limpeza de outra tag", async () => {
    const { keepAwake, load } = createModule();
    const service = new ExpoKeepAwakeService(load);
    await service.setActive("old", true);
    keepAwake.deactivateKeepAwake.mockRejectedValueOnce(new Error("falha"));
    await expect(service.setActive("old", false)).rejects.toBeInstanceOf(KeepAwakeServiceError);

    const cleanup = deferred();
    const cleanupStarted = deferred();
    keepAwake.deactivateKeepAwake.mockImplementationOnce(() => {
      cleanupStarted.resolve();
      return cleanup.promise;
    });
    const activating = service.setActive("new", true);
    await cleanupStarted.promise;
    const releasing = service.setActive("new", false);
    cleanup.resolve();
    await Promise.all([activating, releasing]);

    expect(keepAwake.activateKeepAwakeAsync).not.toHaveBeenCalledWith(tagOf("new"));
  });
});
