import { fireEvent, render, screen } from "@testing-library/react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { constellations, worlds } from "@/model/entities/cosmos";
import { SkyMap } from "@/view/components/SkyMap";

const lyra = constellations[0].stars.map((star) => star.id);

const renderSky = async (lit: string[], props: { onSelect?: jest.Mock; onClose?: jest.Mock } = {}) => {
  const onSelect = props.onSelect ?? jest.fn();
  const onClose = props.onClose ?? jest.fn();
  // No gesture-handler 3, o GestureDetector exige o GestureHandlerRootView, que a tela Cosmos fornece.
  await render(
    <GestureHandlerRootView>
      <SkyMap constellations={constellations} worlds={worlds} lit={lit} reduceMotion onSelect={onSelect} onClose={onClose} />
    </GestureHandlerRootView>,
  );
  await fireEvent(screen.getByTestId("sky-map-viewport"), "layout", {
    nativeEvent: { layout: { width: 360, height: 600 } },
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

  it("oferece botões de zoom, centralizar e fechar como alternativa aos gestos", async () => {
    const { onClose } = await renderSky(lyra);
    for (const name of ["Aproximar", "Afastar", "Centralizar"]) {
      await fireEvent.press(screen.getByRole("button", { name }));
    }
    await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
