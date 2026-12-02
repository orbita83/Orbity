import { useCosmosViewModel } from "../viewmodel/useCosmosViewModel";
import { CosmosContent } from "./cosmos-content";

export default function CosmosScreen() {
  const [state, actions] = useCosmosViewModel();
  return <CosmosContent {...state} actions={actions} />;
}
