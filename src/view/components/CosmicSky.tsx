import { useState } from "react";
import { type LayoutChangeEvent, StyleSheet, View } from "react-native";
import { useReduceMotion } from "../theme/useReduceMotion";
import { CosmicSkyCanvas } from "./CosmicSkyCanvas";
import { useScreenFocused } from "./ScreenFocus";

export type CosmicSkyProps = {
  /** Brilho de fundo da Tela Inicial (radial do painel para o fundo, como no protótipo). */
  glow?: boolean;
  /** Sobrescreve a preferência de movimento reduzido (ex.: telas de entrada que começam estáticas). */
  reduceMotion?: boolean;
};

/**
 * Céu animado atrás do conteúdo da tela (#286): estrelas que cintilam e estrelas cadentes.
 * Decorativo: fora da árvore de acessibilidade e sem receber toques. Fica como primeiro filho
 * da raiz da tela, que mantém o fundo `color.surface`.
 */
export const CosmicSky = ({ glow = false, reduceMotion }: CosmicSkyProps) => {
  const systemReduceMotion = useReduceMotion();
  const isReduced = reduceMotion ?? systemReduceMotion;
  // Fora de foco (a aba continua montada), o céu para e não gera quadros novos (#397).
  const focused = useScreenFocused();
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setFrame((current) => (current.width === width && current.height === height ? current : { width, height }));
  };

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={StyleSheet.absoluteFill}
      onLayout={onLayout}
      testID="cosmic-sky"
    >
      {frame.width > 0 ? <CosmicSkyCanvas width={frame.width} height={frame.height} animate={!isReduced && focused} glow={glow} /> : null}
    </View>
  );
};
