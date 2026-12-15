import { refreshOrbityWidgets } from "@/view/widgets/refreshOrbityWidgets";
import { useAppLifecycleViewModel } from "@/viewmodel/useAppLifecycleViewModel";

/**
 * Ponto raiz dos efeitos globais do app (ADR-0003). Montado uma vez em `src/app/_layout.tsx`,
 * não desenha nada: só mantém a `useAppLifecycleViewModel` ativa durante toda a sessão e entrega a ela
 * o redesenho dos widgets da tela inicial (ADR-0007).
 */
export const AppLifecycle = () => {
  useAppLifecycleViewModel(undefined, refreshOrbityWidgets);
  return null;
};
