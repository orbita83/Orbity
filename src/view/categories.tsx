import { useCategoriesViewModel } from "../viewmodel/useCategoriesViewModel";
import { CategoriesScreenContent } from "./categories-content";

/** Tela Categorias (Configurações → Categorias, issue #213): liga a ViewModel à apresentação. */
const CategoriesScreen = () => {
  const [state, actions] = useCategoriesViewModel();

  return <CategoriesScreenContent {...state} {...actions} onReturn={actions.handleReturnToSettings} />;
};

export default CategoriesScreen;
