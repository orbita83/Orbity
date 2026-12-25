import { useCosmosViewModel } from "../viewmodel/useCosmosViewModel";
import { useFocusSessionViewModel } from "../viewmodel/useFocusSessionViewModel";
import { FocusSessionScreenContent } from "./focus-session-content";
import { focusWorldChoices } from "./focusWorldChoices";
import { useReduceMotion } from "./theme/useReduceMotion";

/** Tela do Modo Foco (Pomodoro, issue #217): conecta a ViewModel à apresentação. */
const FocusSessionScreen = () => {
  const [state, actions] = useFocusSessionViewModel();
  // O mesmo astro equipado do Cosmos: trocar aqui vale lá e persiste (#611, RF-0018).
  const [{ snapshot, worlds, constellations }, cosmosActions] = useCosmosViewModel();
  const reduceMotion = useReduceMotion();
  const { handleBack, ...restActions } = actions;

  return (
    <FocusSessionScreenContent
      world={worlds.find(item => item.id === snapshot?.equipped) ?? worlds[0]}
      worldChoices={snapshot ? focusWorldChoices(worlds, constellations, snapshot.lit) : []}
      onSelectWorld={(id) => void cosmosActions.equip(id)}
      {...state}
      {...restActions}
      reduceMotion={reduceMotion}
      onBack={handleBack}
    />
  );
};

export default FocusSessionScreen;
