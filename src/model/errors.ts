import type { RemovedRoutineTask } from "@/model/entities/routine";

/**
 * Erros puros de domínio (ARCHITECTURE.md §5). O tipo da falha é a própria subclasse:
 * a ViewModel separa erros previstos de inesperados com `instanceof DomainError` e
 * escolhe a mensagem pela subclasse.
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}

/** Falha ao solicitar ao sistema a abertura de um endereço externo. */
export class ExternalLinkServiceError extends DomainError {
  constructor() {
    super("Não foi possível abrir a política de privacidade. Tente novamente ou copie o endereço abaixo para o navegador.");
    this.name = "ExternalLinkServiceError";
  }
}

/**
 * Entrada que viola uma regra de negócio. A mensagem já é a que a tela mostra.
 * `field` indica o campo da entrada que falhou, quando a regra é de um campo só,
 * para a ViewModel mostrar o erro junto dele (ex.: `"title"`).
 */
export class ValidationError extends DomainError {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

/** Falha técnica ao guardar ou ler dados. Admite nova tentativa. */
export class DataSourceError extends DomainError {
  constructor(message: string = "Falha ao acessar o armazenamento local.") {
    super(message);
    this.name = "DataSourceError";
  }
}

/**
 * A tarefa saiu da rotina, mas a leitura seguinte e a devolução automática falharam (#584). Leva o retrato da
 * tarefa, para a ViewModel ainda oferecer "Desfazer". Admite nova tentativa, como `DataSourceError`.
 */
export class RoutineTaskRemovalError extends DataSourceError {
  constructor(readonly removed: RemovedRoutineTask) {
    super("A tarefa saiu da rotina, mas não foi possível confirmar a gravação.");
    this.name = "RoutineTaskRemovalError";
  }
}

/**
 * A tarefa nova foi gravada na rotina, mas a leitura seguinte falhou (#515). A ViewModel trata a inclusão como
 * feita: limpa o campo, para um novo toque não gravar a tarefa duas vezes. Admite nova tentativa da leitura.
 */
export class RoutineTaskAddedError extends DataSourceError {
  constructor() {
    super("A tarefa foi adicionada, mas não foi possível ler a rotina de novo.");
    this.name = "RoutineTaskAddedError";
  }
}

/** Banco gravado por uma versão mais nova do app. Não admite nova tentativa (D14). */
export class SchemaVersionError extends DomainError {
  constructor(message: string = "O banco está em uma versão mais nova que a do app.") {
    super(message);
    this.name = "SchemaVersionError";
  }
}

/** Falha técnica ao consultar, agendar ou cancelar notificações locais (ADR-0002). */
export class NotificationServiceError extends DomainError {
  constructor(message: string = "Falha ao acessar o serviço de notificações locais.") {
    super(message);
    this.name = "NotificationServiceError";
  }
}

/**
 * O dia local mudou entre a leitura e a ação: a ocorrência que estava na tela já não é a de hoje (#505).
 * Nada é gravado; a ViewModel relê e mostra o estado de hoje, sem aviso de falha.
 */
export class DayChangedError extends DomainError {
  constructor(message: string = "O dia mudou desde a última leitura.") {
    super(message);
    this.name = "DayChangedError";
  }
}

/** Falha técnica ao manter a tela acesa ou ao liberá-la (ADR-0005). Não afeta a sessão de foco. */
export class KeepAwakeServiceError extends DomainError {
  constructor(message: string = "Falha ao controlar a tela acesa do aparelho.") {
    super(message);
    this.name = "KeepAwakeServiceError";
  }
}
