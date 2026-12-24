/**
 * Casos de uso globais das notificações locais, acionados na raiz do app
 * (`AppLifecycle` → `useAppLifecycleViewModel`, ADR-0003) e no formulário de tarefa.
 */
export interface INotificationUseCases {
  /**
   * Faz os lembretes do Orbity aparecerem também com o app em primeiro plano (#269).
   * Nunca lança: uma falha só deixa de exibir o banner, sem afetar o app.
   */
  startForegroundPresentation(): void;
  /**
   * Escuta o toque do estudante num lembrete de tarefa para a ViewModel raiz abrir a aba Tarefas
   * (RF-0021 CA-06), inclusive o toque que abriu o app (início a frio, #270). Cada toque chega uma única vez.
   * Devolve a função que encerra a escuta.
   */
  onTaskReminderPress(onPress: (taskId?: string) => void): () => void;
  /**
   * Escuta o toque num lembrete de rotina (#501) para a ViewModel raiz abrir o detalhe dela, inclusive no
   * início a frio. Devolve a função que encerra a escuta.
   */
  onRoutineReminderPress?(onPress: (routineId: string) => void): () => void;
  /**
   * Indica se vale convidar o estudante a permitir alarmes exatos (#293): as notificações estão permitidas,
   * mas o sistema pode adiar os lembretes por alguns minutos. Nunca lança; numa falha, responde `false`.
   */
  shouldAskForExactReminders(): Promise<boolean>;
  /** Abre a tela do sistema em que o estudante permite alarmes exatos ao Orbity. Nunca lança. */
  openExactReminderSettings(): Promise<void>;
  /**
   * Reagenda os lembretes futuros quando a permissão de alarmes exatos pode ter mudado (#293):
   * na primeira chamada da execução e, depois, sempre que o estado da permissão mudar.
   * Ao ganhar a permissão, os lembretes passam a ser exatos; ao perdê-la, o sistema apaga os alarmes
   * exatos do app, e o reagendamento os recupera como aproximados. Nunca lança.
   */
  refreshExactReminders(): Promise<void>;
}
