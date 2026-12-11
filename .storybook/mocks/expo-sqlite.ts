/**
 * `expo-sqlite` no Storybook (#403). A versão web do pacote carrega o módulo com `require`, que não existe
 * no navegador. As histórias usam dados de protótipo e nunca abrem o banco: se algo tentar, a abertura
 * falha com uma mensagem clara, que a ViewModel trata como qualquer falha de leitura.
 */
export type SQLiteBindValue = string | number | null | boolean | Uint8Array;
export type SQLiteDatabase = never;

export const openDatabaseAsync = async (): Promise<SQLiteDatabase> => {
  throw new Error("O banco SQLite não está disponível no Storybook.");
};
