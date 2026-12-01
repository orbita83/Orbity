import { useCosmosViewModel } from "../viewmodel/useCosmosViewModel";
import { CosmosScreenContent } from "./cosmos-content";
import { useReduceMotion } from "./theme/useReduceMotion";

/** Tela Cosmos: liga a ViewModel à apresentação (CosmosScreenContent). */
const CosmosScreen = () => {
  const [state, actions] = useCosmosViewModel();
  const reduceMotion = useReduceMotion();

  return (
    <CosmosScreenContent
      status={state.status}
      error={state.error}
      stars={state.stars}
      view={state.view}
      selectedId={state.selectedId}
      reduceMotion={reduceMotion}
      onRetry={() => void actions.retry()}
      onChangeView={actions.handleChangeView}
      onSelect={actions.handleSelect}
      onClearSelection={actions.handleClearSelection}
      onOpenFromList={actions.handleOpenFromList}
    />
  );
};

export default CosmosScreen;
