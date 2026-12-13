import React from "react";
import { StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { FilterChips } from "@/view/components/FilterChips";

describe("FilterChips", () => {
  it("quebra linha no radiogroup e evita encolhimento abaixo do rótulo em fonte ampliada", async () => {
    await render(
      <FilterChips selectedFilter="all" onSelectFilter={jest.fn()} />,
    );

    const group = screen.getByLabelText("Filtros de tarefas");
    expect(group.props.accessibilityRole).toBe("radiogroup");
    const containerStyle = StyleSheet.flatten(group.props.style);
    expect(containerStyle.flexDirection).toBe("row");
    expect(containerStyle.flexWrap).toBe("wrap");

    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);

    for (const radio of radios) {
      const focusContainer = radio.parent;
      expect(focusContainer).toBeTruthy();
      const wrapperStyle = StyleSheet.flatten(focusContainer?.props.style);
      expect(wrapperStyle.flexGrow).toBe(1);
      expect(wrapperStyle.flexShrink).toBe(0);
      expect(wrapperStyle.minWidth).toBeUndefined();
    }
  });

  it("aciona onSelectFilter com o filtro escolhido e expõe o estado selecionado", async () => {
    const onSelectFilter = jest.fn();
    await render(
      <FilterChips selectedFilter="pending" onSelectFilter={onSelectFilter} />,
    );

    const pendingChip = screen.getByRole("radio", {
      name: "Filtrar por Pendentes",
    });
    const completedChip = screen.getByRole("radio", {
      name: "Filtrar por Concluídas",
    });

    expect(pendingChip.props.accessibilityState).toMatchObject({
      checked: true,
    });
    expect(completedChip.props.accessibilityState).toMatchObject({
      checked: false,
    });

    fireEvent.press(completedChip);
    expect(onSelectFilter).toHaveBeenCalledWith("completed");
  });
});
