import type { StudentIdentity, StudentProfile } from "@/model/entities/studentProfile";

/**
 * Contrato público dos casos de uso de perfil do estudante.
 */
export interface IProfileUseCases {
  /**
   * Consulta o perfil consolidado do estudante: a identificação guardada e as métricas
   * calculadas na hora (a sequência é a mesma da Tela Inicial).
   */
  getProfile(): Promise<StudentProfile>;

  /**
   * Atualiza o nome do estudante após aplicar as validações de negócio. Devolve só a identificação
   * salva: renomear não muda as métricas, e uma falha ao calculá-las não deve impedir a gravação.
   *
   * @param name Nome fornecido pelo estudante.
   * @throws {ValidationError} Caso o nome esteja vazio ou ultrapasse 60 caracteres.
   */
  updateName(name: string): Promise<StudentIdentity>;
}
