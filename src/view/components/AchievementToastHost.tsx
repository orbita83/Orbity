import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAchievementToastViewModel } from "@/viewmodel/useAchievementToastViewModel";
import { themes } from "../theme/tokens";
import { useReduceMotion } from "../theme/useReduceMotion";
import { AchievementToast } from "./AchievementToast";

const theme = themes.cosmic;
const TIMING = { visibleMs: theme.motion.toastVisible, exitMs: theme.motion.durationMedium } as const;

/**
 * Camada global dos toasts de conquista (conquistas.md D5), montada uma vez em `src/app/_layout.tsx`
 * sobre as abas. Não bloqueia toques fora do aviso.
 */
export const AchievementToastHost = () => {
  const [{ current, queued, leaving }, { handlePress }] = useAchievementToastViewModel(TIMING);
  const reduceMotion = useReduceMotion();
  const insets = useSafeAreaInsets();

  if (!current) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.layer,
        {
          paddingTop: insets.top + theme.space.sm,
          paddingLeft: insets.left + theme.space.md,
          paddingRight: insets.right + theme.space.md,
        },
      ]}
    >
      <AchievementToast
        key={current.id}
        achievement={current}
        queued={queued}
        leaving={leaving}
        reduceMotion={reduceMotion}
        onPress={handlePress}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  layer: { position: "absolute", top: 0, left: 0, right: 0 },
});
