import { useCallback, useEffect, useRef, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import type { FocusWorld } from "../../viewmodel/useCosmosViewModel";
import { planetImages } from "../planetImages";
import PlanetScene from "../planets/planet-scene";

const SCENE_BOOT_TIMEOUT_MS = 6000;

type FocusWorldPlanetProps = {
  world: FocusWorld;
  size: number;
  progress: number;
  running: boolean;
  reduceMotion: boolean;
};

type FocusWorldSceneProps = Omit<FocusWorldPlanetProps, "reduceMotion">;

const FocusWorldScene = ({
  world,
  size,
  progress,
  running,
}: FocusWorldSceneProps) => {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const worldIdRef = useRef(world.id);

  useEffect(() => {
    worldIdRef.current = world.id;
  }, [world.id]);

  useEffect(() => {
    if (failed || ready) return;
    const timer = setTimeout(() => {
      if (__DEV__) {
        console.warn("[FocusWorldPlanet] Fallback 2D após timeout de inicialização 3D.", {
          worldId: worldIdRef.current,
        });
      }
      setFailed(true);
    }, SCENE_BOOT_TIMEOUT_MS);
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
