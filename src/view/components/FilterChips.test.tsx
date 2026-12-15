import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { FilterChips } from "@/view/components/FilterChips";

describe("FilterChips", () => {
  it("expõe o radiogroup com os rótulos completos preparados para fonte ampliada", async () => {
    await render(
      <FilterChips selectedFilter="all" onSelectFilter={jest.fn()} />,
    );

    const group = screen.getByLabelText("Filtros de tarefas");
    expect(group.props.accessibilityRole).toBe("radiogroup");

    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);

    for (const labelText of ["Todos", "Pendentes", "Concluídas"]) {
      const label = screen.getByText(labelText);
      expect(label.props.allowFontScaling).toBe(true);
      expect(label.props.numberOfLines).toBeUndefined();
    }
  });

  it("aciona onSelectFilter com o filtro escolhido e expõe o estado selecionado", async () => {
    const onSelectFilter = jest.fn();
    await render(
      <FilterChips selectedFilter="pending" onSelectFilter={onSelectFilter} />,
    );

    const pendingChip = screen.getByRole("radio", {
      name: "Filtrar por Pendentes",
      checked: true,
    });
    const completedChip = screen.getByRole("radio", {
      name: "Filtrar por Concluídas",
      checked: false,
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
