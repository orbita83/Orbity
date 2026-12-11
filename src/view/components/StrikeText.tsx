import { useState } from "react";
import { Platform, type StyleProp, StyleSheet, Text, type TextStyle, View } from "react-native";
import { themes, type OrbityTheme } from "../theme/tokens";

export type StrikeTextProps = {
  text: string;
  /** Desenha o risco sobre cada linha do texto (tarefa concluída). */
  struck: boolean;
  style?: StyleProp<TextStyle>;
  theme?: OrbityTheme;
};

/** Posição de uma linha do texto, vinda do `onTextLayout`. */
type StrikeLine = { x: number; y: number; width: number; height: number };

/**
 * Texto com risco desenhado pelo app (#404), em vez do `textDecorationLine` nativo: no Android com a nova
 * arquitetura, trocar só a decoração não redesenha o texto (facebook/react-native#58579), e o tachado
 * nativo é fino demais. O risco tem 2 dp, na cor de ação, e acompanha cada linha do texto quebrado.
 * É só visual: o estado concluído chega ao leitor de tela pelo checkbox do card.
 */
/** O web (Storybook) não tem `onTextLayout` no react-native-web 0.21: lá o risco é o nativo do navegador. */
const DRAWS_OWN_STRIKE = Platform.OS !== "web";

export const StrikeText = ({ text, struck, style, theme = themes.cosmic }: StrikeTextProps) => {
  const [lines, setLines] = useState<readonly StrikeLine[]>([]);
  const styles = createStyles(theme);
  if (!DRAWS_OWN_STRIKE) {
    return (
      <Text allowFontScaling style={[style, struck && styles.webStrike]}>
        {text}
      </Text>
    );
  }
  return (
    <View style={styles.wrapper}>
      <Text
        allowFontScaling
        style={style}
        onTextLayout={(event) =>
          setLines(event.nativeEvent.lines.map(({ x, y, width, height }) => ({ x, y, width, height })))
        }
      >
        {text}
      </Text>
      {struck
        ? lines
            .filter((line) => line.width > 0)
            .map((line, index) => (
              <View
                key={index}
                testID="strike-line"
                pointerEvents="none"
                accessible={false}
                importantForAccessibility="no"
                style={[
                  styles.strike,
                  { left: line.x, width: line.width, top: line.y + line.height / 2 - theme.focus.ringWidth / 2 },
                ]}
              />
            ))
        : null}
    </View>
  );
};

const createStyles = (theme: OrbityTheme) =>
  StyleSheet.create({
    wrapper: { flexShrink: 1, alignSelf: "stretch" },
    webStrike: { textDecorationLine: "line-through", textDecorationColor: theme.color.action },
    strike: {
      position: "absolute",
      // Mesma espessura dos traços de 2 dp do ODS (anel de foco e círculos de concluir).
      height: theme.focus.ringWidth,
      borderRadius: theme.focus.ringWidth / 2,
      backgroundColor: theme.color.action,
    },
  });
