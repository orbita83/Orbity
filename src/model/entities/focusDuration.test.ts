import { FOCUS_DURATIONS, focusStarsPerBlock } from "@/model/entities/focusDuration";

describe("focusStarsPerBlock", () => {
  it("rende uma estrela por dez minutos, arredondando para cima (RF-0017)", () => {
    expect(focusStarsPerBlock(15)).toBe(2);
    expect(focusStarsPerBlock(25)).toBe(3);
    expect(focusStarsPerBlock(45)).toBe(5);
  });

  it("segue a mesma conta inteira da carteira SQLite, (minutos + 9) / 10, em todas as durações", () => {
    for (const minutes of FOCUS_DURATIONS) {
      expect(focusStarsPerBlock(minutes)).toBe(Math.trunc((minutes + 9) / 10));
    }
  });
});
