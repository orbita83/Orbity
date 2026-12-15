import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, RadialGradient, Rect, Stop } from "react-native-svg";
import { orbitBackgroundTokens as orbit, themes } from "../theme/tokens";

const theme = themes.cosmic;

/**
 * Desenho de referência num telefone de 412 × 915 dp. O `slice` cobre a tela inteira a partir do topo,
 * e o traço não acompanha a escala (`non-scaling-stroke`): as linhas ficam sempre com `border.width-thin`.
 */
const FRAME = { width: 412, height: 915 };
const ORBITS = {
  center: { x: 380, y: 90 },
  tilt: -18,
  outer: { rx: 330, ry: 150 },
  middle: { rx: 240, ry: 108 },
  inner: { rx: 150, ry: 66 },
};
const BODIES = { planet: { x: 168, y: 152, r: 4 }, moon: { x: 96, y: 262, r: 3 } };
const LOWER_ORBIT = { x: 60, y: 760, rx: 260, ry: 90, tilt: -12 };
const GLOW = { rx: 288, ry: 320, fadeAt: 0.7 };

/**
 * Fundo das telas (#373): órbitas de missão paradas, com dois astros no caminho e um brilho suave no canto.
 * Substitui o céu animado, que lia como noite e descanso; o céu fica só na sessão de foco.
 * Decorativo e estático: fora da árvore de acessibilidade, sem receber toques e sem movimento. O texto
 * rola por cima dele, por isso os astros ficam esmaecidos (`orbit.bodyOpacity`) e nunca derrubam o contraste.
 * Fica como primeiro filho da raiz da tela, que mantém o fundo `color.surface`.
 */
export const OrbitBackground = () => (
  <View
    pointerEvents="none"
    accessible={false}
    importantForAccessibility="no-hide-descendants"
    accessibilityElementsHidden
    aria-hidden
    style={StyleSheet.absoluteFill}
    testID="orbit-background"
  >
    <Svg width="100%" height="100%" viewBox={`0 0 ${FRAME.width} ${FRAME.height}`} preserveAspectRatio="xMidYMin slice">
      <Defs>
        <RadialGradient
          id="orbit-glow"
          cx={FRAME.width}
          cy={0}
          rx={GLOW.rx}
          ry={GLOW.ry}
          fx={FRAME.width}
          fy={0}
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset={0} stopColor={orbit.glow} stopOpacity={orbit.glowOpacity} />
          <Stop offset={GLOW.fadeAt} stopColor={orbit.glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={FRAME.width} height={FRAME.height} fill="url(#orbit-glow)" />
      <G fill="none" transform={`rotate(${ORBITS.tilt} ${ORBITS.center.x} ${ORBITS.center.y})`}>
        <Ellipse
          cx={ORBITS.center.x}
          cy={ORBITS.center.y}
          rx={ORBITS.outer.rx}
          ry={ORBITS.outer.ry}
          stroke={orbit.lineOuter}
          strokeWidth={theme.border.widthThin}
          vectorEffect="non-scaling-stroke"
        />
        <Ellipse
          cx={ORBITS.center.x}
          cy={ORBITS.center.y}
          rx={ORBITS.middle.rx}
          ry={ORBITS.middle.ry}
          stroke={orbit.lineMiddle}
          strokeWidth={theme.border.widthThin}
          vectorEffect="non-scaling-stroke"
        />
        <Ellipse
          cx={ORBITS.center.x}
          cy={ORBITS.center.y}
          rx={ORBITS.inner.rx}
          ry={ORBITS.inner.ry}
          stroke={orbit.lineInner}
          strokeOpacity={orbit.lineInnerOpacity}
          strokeDasharray={orbit.lineInnerDash}
          strokeWidth={theme.border.widthThin}
          vectorEffect="non-scaling-stroke"
        />
      </G>
      <Circle cx={BODIES.planet.x} cy={BODIES.planet.y} r={BODIES.planet.r} fill={orbit.planet} fillOpacity={orbit.bodyOpacity} />
      <Circle cx={BODIES.moon.x} cy={BODIES.moon.y} r={BODIES.moon.r} fill={orbit.moon} fillOpacity={orbit.bodyOpacity} />
      <Ellipse
        cx={LOWER_ORBIT.x}
        cy={LOWER_ORBIT.y}
        rx={LOWER_ORBIT.rx}
        ry={LOWER_ORBIT.ry}
        fill="none"
        stroke={orbit.lineOuter}
        strokeWidth={theme.border.widthThin}
        vectorEffect="non-scaling-stroke"
        transform={`rotate(${LOWER_ORBIT.tilt} ${LOWER_ORBIT.x} ${LOWER_ORBIT.y})`}
      />
    </Svg>
  </View>
);
