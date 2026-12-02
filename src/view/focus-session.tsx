import { useCosmosViewModel } from "../viewmodel/useCosmosViewModel";
import { useFocusSessionViewModel } from "../viewmodel/useFocusSessionViewModel";
import { FocusSessionScreenContent } from "./focus-session-content";
import { useReduceMotion } from "./theme/useReduceMotion";

/** Tela do Modo Foco (Pomodoro, issue #217): conecta a ViewModel à apresentação. */
const FocusSessionScreen = () => {
  const [state, actions] = useFocusSessionViewModel();
  const [{snapshot, worlds}] = useCosmosViewModel();
  const reduceMotion = useReduceMotion();
  const { handleBack, ...restActions } = actions;

  return (
    <FocusSessionScreenContent
      world={worlds.find(item => item.id === snapshot?.equipped) ?? worlds[0]}
      {...state}
      {...restActions}
      reduceMotion={reduceMotion}
      onBack={handleBack}
    />
  );
};

export default FocusSessionScreen;
