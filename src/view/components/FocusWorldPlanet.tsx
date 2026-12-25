import { useCallback, useEffect, useRef, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import type { FocusWorld } from "../../viewmodel/useCosmosViewModel";
import { planetImages } from "../planetImages";
import PlanetScene from "../planets/planet-scene";

const SLOW_BOOT_WARNING_MS = 6000;

type FocusWorldPlanetProps = {
  world: FocusWorld;
  size: number;
  progress: number;
  running: boolean;
  reduceMotion: boolean;
  /**
   * Tela fora de foco (#610): a cena 3D continua montada, mas para de desenhar. Ao voltar, o planeta
   * segue de onde estava, sem recarregar nem mostrar a imagem parada de novo.
   */
  paused?: boolean;
};

type FocusWorldSceneProps = Omit<FocusWorldPlanetProps, "reduceMotion">;

const FocusWorldScene = ({
  world,
  size,
  progress,
  running,
  paused,
}: FocusWorldSceneProps) => {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const worldIdRef = useRef(world.id);

  useEffect(() => {
    worldIdRef.current = world.id;
  }, [world.id]);

  // Boot lento não é falha: em aparelho de entrada a WebView leva alguns segundos para gerar as texturas.
  // O poster cobre a espera e a cena é revelada quando ficar pronta; só erro real descarta o 3D (#551).
  useEffect(() => {
    if (failed || ready) return;
    const timer = setTimeout(() => {
      if (__DEV__) {
        console.warn("[FocusWorldPlanet] Inicialização 3D lenta; poster 2D mantido até a cena ficar pronta.", {
          worldId: worldIdRef.current,
        });
      }
    }, SLOW_BOOT_WARNING_MS);
    return () => clearTimeout(timer);
  }, [failed, ready]);

  const handleReady = useCallback(() => {
    setReady(true);
  }, []);

  const handleUnavailable = useCallback((reason?: string) => {
    if (__DEV__) {
      console.warn("[FocusWorldPlanet] Fallback 2D ativado.", {
        worldId: worldIdRef.current,
        reason,
      });
    }
    setFailed(true);
  }, []);

  const showScene = !failed;
  const showPoster = failed || !ready;

  return (
    <>
      {showScene && (
        <View
          testID="focus-world-planet-scene"
          style={styles.sceneLayer}
          pointerEvents="none"
        >
          <PlanetScene
            world={world}
            size={size}
            progress={progress}
            running={running}
            paused={paused}
            onReady={handleReady}
            onUnavailable={handleUnavailable}
          />
        </View>
      )}
      {showPoster && (
        <Image
          testID="focus-world-planet-poster"
          accessible={false}
          source={planetImages[world.id]}
          resizeMode="contain"
          style={[
            styles.poster,
            showScene && styles.posterOverlay,
            { width: size, height: size },
          ]}
        />
      )}
    </>
  );
};

/** Exibe o modelo 3D do planeta equipado mantendo poster 2D durante o boot e em caso de falha. */
export const FocusWorldPlanet = ({
  world,
  size,
  progress,
  running,
  reduceMotion,
  paused = false,
}: FocusWorldPlanetProps) => {
  const stage = Math.min(3, Math.floor(progress * 4));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={world.name + ". " + world.formationStages[stage]}
      style={[styles.root, { width: size, height: size }]}
    >
      {reduceMotion ? (
        <Image
          testID="focus-world-planet-poster"
          accessible={false}
          source={planetImages[world.id]}
          resizeMode="contain"
          style={[
            styles.poster,
            { width: size, height: size },
          ]}
        />
      ) : (
        <FocusWorldScene
          world={world}
          size={size}
          progress={progress}
          running={running}
          paused={paused}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: "relative",
    overflow: "hidden",
  },
  sceneLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  poster: {
    backgroundColor: "transparent",
  },
  posterOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
  },
});
