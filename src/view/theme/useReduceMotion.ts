import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Acompanha a preferência do sistema por movimento reduzido (ODS 1.2, Movimento).
 *
 * `untilKnown` é o valor usado enquanto a consulta ao sistema não responde. O padrão é `false`;
 * telas que animam logo na entrada (ex.: onboarding) passam `true` para não mover nada antes de
 * saber a preferência. Se a consulta falhar, o valor inicial continua valendo.
 */
export function useReduceMotion(untilKnown = false) {
  const [reduceMotion, setReduceMotion] = useState(untilKnown);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((enabled) => mounted && setReduceMotion(enabled))
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener?.("reduceMotionChanged", setReduceMotion);
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  return reduceMotion;
}
