import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { constellations, worlds } from "@/model/entities/cosmos";
import { SkyMap } from "@/view/components/SkyMap";

const lyra = constellations[0].stars.map((star) => star.id);

const renderSky = async (
  lit: string[],
  props: { onSelect?: jest.Mock; onClose?: jest.Mock; layout?: { width: number; height: number } } = {},
) => {
  const onSelect = props.onSelect ?? jest.fn();
  const onClose = props.onClose ?? jest.fn();
  // No gesture-handler 3, o GestureDetector exige o GestureHandlerRootView, que a tela Cosmos fornece.
  await render(
    <GestureHandlerRootView>
      <SkyMap constellations={constellations} worlds={worlds} lit={lit} reduceMotion onSelect={onSelect} onClose={onClose} />
    </GestureHandlerRootView>,
  );
  await fireEvent(screen.getByTestId("sky-map-viewport"), "layout", {
    nativeEvent: { layout: props.layout ?? { width: 360, height: 600 } },
  });
  return { onSelect, onClose };
};

describe("SkyMap", () => {
  it("convida a completar uma constelação quando o céu está vazio", async () => {
    await render(
      <SkyMap constellations={constellations} worlds={worlds} lit={[]} reduceMotion onSelect={jest.fn()} onClose={jest.fn()} />,
    );
    expect(screen.getByText("Complete uma constelação para vê-la aqui")).toBeTruthy();
  });

  it("mostra só as constelações completas como alvos e abre a escolhida", async () => {
    const { onSelect } = await renderSky([...lyra, "cyg-1"]);
    expect(screen.queryByText("Complete uma constelação para vê-la aqui")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Lyra, Cristais de Lyra, completa" }));
    expect(onSelect).toHaveBeenCalledWith(0);
    expect(screen.queryByRole("button", { name: /^Cygnus/ })).toBeNull();
  });

  it("numa janela baixa o céu mantém 320 dp, para as regiões continuarem com 48 dp e 8 dp de folga", async () => {
    await renderSky(constellations.flatMap((group) => group.stars.map((star) => star.id)), {
      layout: { width: 700, height: 200 },
    });
    const canvas = StyleSheet.flatten(screen.getByTestId("sky-map-canvas").props.style);
    expect(canvas.width).toBe(320);
    expect(canvas.height).toBe(320);
    const region = StyleSheet.flatten(screen.getByTestId("sky-map-lyra").props.style);
    expect((parseFloat(region.width) / 100) * canvas.width).toBeGreaterThanOrEqual(48);
  });

  it("Centralizar volta à escala 1 com o céu no centro", async () => {
    await renderSky(lyra, { layout: { width: 700, height: 200 } });
    await fireEvent.press(screen.getByRole("button", { name: "Aproximar" }));
    await fireEvent.press(screen.getByRole("button", { name: "Aproximar" }));
    await fireEvent.press(screen.getByRole("button", { name: "Centralizar" }));
    const transform = StyleSheet.flatten(screen.getByTestId("sky-map-canvas").props.style).transform as Record<string, number>[];
    expect(Object.assign({}, ...transform)).toEqual({ translateX: 0, translateY: 0, scale: 1 });
  });

  it("oferece botões de zoom, centralizar e fechar como alternativa aos gestos", async () => {
    const { onClose } = await renderSky(lyra);
    for (const name of ["Aproximar", "Afastar", "Centralizar"]) {
      await fireEvent.press(screen.getByRole("button", { name }));
    }
    await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("com as oito constelações completas, cada uma é um alvo próprio, dentro do céu e afastado dos vizinhos", async () => {
    await renderSky(constellations.flatMap((group) => group.stars.map((star) => star.id)));
    expect(screen.getAllByRole("button", { name: /, completa$/ })).toHaveLength(constellations.length);

    const regions = constellations.map((group) => {
      const style = StyleSheet.flatten(screen.getByTestId(`sky-map-${group.id}`).props.style);
      const [left, top, width, height] = [style.left, style.top, style.width, style.height].map((value) => parseFloat(value));
      return { left, top, right: left + width, bottom: top + height };
    });
    regions.forEach((region) => {
      expect(region.left).toBeGreaterThanOrEqual(0);
      expect(region.top).toBeGreaterThanOrEqual(0);
      expect(region.right).toBeLessThanOrEqual(100);
      expect(region.bottom).toBeLessThanOrEqual(100);
    });
    // Entre alvos vizinhos, pelo menos 10/400 do céu (8 dp numa tela de 320 dp, MOB-2).
    regions.forEach((a, i) =>
      regions.slice(i + 1).forEach((b) => {
        const gap = Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom);
        expect(gap).toBeGreaterThanOrEqual(2.5);
      }),
    );
  });
});
