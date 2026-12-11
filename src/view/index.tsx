import { useReduceMotion } from "./theme/useReduceMotion";
import { useHomeViewModel } from "../viewmodel/useHomeViewModel";
import { HomeScreenContent } from "./index-content";

/** Tela Início: liga a ViewModel à apresentação (HomeScreenContent). A ViewModel recalcula ao ganhar foco. */
const HomeScreen = () => {
  const [state, actions] = useHomeViewModel();
  const reduceMotion = useReduceMotion();

  return (
    <HomeScreenContent
      status={state.status}
      error={state.error}
      summary={state.summary}
      name={state.name}
      balance={state.balance}
      constellation={state.constellation}
      achievements={state.achievements}
      todayItems={state.todayItems}
      starCelebration={state.starCelebration}
      paused={!state.focused}
      reduceMotion={reduceMotion}
      onRetry={() => void actions.retry()}
      onStartFocus={actions.handleOpenFocus}
      onOpenSettings={actions.handleOpenSettings}
      onOpenAchievements={actions.handleOpenAchievements}
      onOpenCosmos={actions.handleOpenCosmos}
      onOpenTasks={actions.handleOpenTasks}
      onToggleTodayItem={(item) => void actions.toggleTodayItem(item)}
      onOpenTodayItem={actions.handleOpenTodayItem}
      toggleFailed={state.toggleFailed}
      onRetryToggle={() => void actions.retryToggle()}
    />
  );
};

export default HomeScreen;
