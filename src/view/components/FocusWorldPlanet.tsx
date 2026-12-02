import { planetImages } from "../planetImages";
import { useCallback, useState } from "react";
import { Image, View } from "react-native";
import PlanetScene from "../planets/planet-scene";
import type { FocusWorld } from "../../viewmodel/useCosmosViewModel";

type Props = {
  world: FocusWorld;
  size: number;
  progress: number;
  running: boolean;
  reduceMotion: boolean;
};

export function FocusWorldPlanet({
  world,
  size,
  progress,
  running,
  reduceMotion,
}: Props) {
  const [failed, setFailed] = useState(false);
  const unavailable = useCallback(async () => setFailed(true), []);
  const stage = Math.min(3, Math.floor(progress * 4));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={world.name + ". " + world.formationStages[stage]}
      style={{ width: size, height: size }}
    >
      {reduceMotion || failed ? (
        <Image
          accessible={false}
          source={planetImages[world.id]}
          style={{ width: size, height: size, borderRadius: size / 2 }}
        />
      ) : (
        <PlanetScene
          world={world}
          progress={progress}
          running={running}
          onUnavailable={unavailable}
          dom={{
            useExpoDOMWebView: false,
            style: {
              width: size,
              height: size,
              flex: 0,
              backgroundColor: "transparent",
            },
            scrollEnabled: false,
          }}
        />
      )}
    </View>
  );
}
