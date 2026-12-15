/**
 * Resumo do Cosmos mostrado no Perfil: o planeta equipado e a constelação em andamento.
 */
export interface ProfileCosmos {
  /** Planeta equipado no Cosmos (o subtítulo "Explorando …" do Perfil). */
  readonly worldName: string;
  /** Constelação ainda incompleta, ou a última quando todas estão completas. */
  readonly constellationName: string;
  readonly constellationLit: number;
  readonly constellationTotal: number;
}

/**
 * Entidade de domínio que representa o perfil do estudante no Orbity.
 * Não possui dependências de bibliotecas externas ou frameworks.
 */
export interface StudentProfile {
  readonly id: string;
  readonly name: string;
  readonly streakDays: number;
  readonly achievementsCount: number;
  /** Tamanho do catálogo de conquistas (as secretas contam), para o "X de N". */
  readonly achievementsTotal: number;
  /** Minutos inteiros focados no Modo Foco, nas sessões encerradas e na ativa (#540). */
  readonly studyMinutes: number;
  /** Estrelas acesas no Cosmos, somando todas as constelações. */
  readonly litStars: number;
  /** Categorias de estudo existentes (as padrão contam). */
  readonly categoriesCount: number;
  /** `null` quando o Cosmos não está disponível para o perfil. */
  readonly cosmos: ProfileCosmos | null;
}

/**
 * Parte do perfil guardada pelo DataSource: só a identificação do estudante.
 * As métricas não são guardadas: o caso de uso as calcula a partir dos dados reais do app.
 */
export type StudentIdentity = Pick<StudentProfile, "id" | "name">;
