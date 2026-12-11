/**
 * Versão dos dados salvos: muda a cada gravação no banco (#402). Uma tela que guarda a versão da última
 * leitura pula a releitura quando nada foi gravado desde então.
 */
export interface IDataVersionDataSource {
  current(): number;
}
