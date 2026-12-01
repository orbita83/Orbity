import { useAchievementsViewModel } from "../viewmodel/useAchievementsViewModel";
import { AchievementsScreenContent } from "./achievements-content";

/** Tela Conquistas (Perfil → Conquistas e painel da Início, issue #216): liga a ViewModel à apresentação. */
const AchievementsScreen = () => {
  const [state, actions] = useAchievementsViewModel();

  return <AchievementsScreenContent {...state} {...actions} onReturn={actions.handleReturnToProfile} />;
};

export default AchievementsScreen;
