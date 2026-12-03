import { LocalDate } from "@/model/entities/localDate";
import { buildStreakWeek, calculateStreak } from "@/model/entities/streak";

const D = LocalDate.parse("2026-11-14");
const day = (offset: number) => D.addDays(offset);

describe("calculateStreak", () => {
  it("sem dias registrados, a sequência é 0", () => {
    expect(calculateStreak([], D)).toEqual({ currentDays: 0, lastActiveDate: null, asOf: D });
  });

  it("RF-0015 CA-01: atividade hoje dá 1", () => {
    expect(calculateStreak([day(0)], D).currentDays).toBe(1);
  });

  it("RF-0015 CA-02: hoje e ontem dão 2", () => {
    expect(calculateStreak([day(0), day(-1)], D).currentDays).toBe(2);
  });

  it("RF-0015 CA-03: dias repetidos contam uma vez", () => {
    expect(calculateStreak([day(0), day(0), day(-1)], D).currentDays).toBe(2);
  });

  it("RF-0015 CA-04: atividade só ontem mantém 1 até o fim de hoje", () => {
    const snapshot = calculateStreak([day(-1)], D);
    expect(snapshot.currentDays).toBe(1);
    expect(snapshot.lastActiveDate?.equals(day(-1))).toBe(true);
  });

  it("RF-0015 CA-05: atividade mais recente anteontem zera a sequência", () => {
    const snapshot = calculateStreak([day(-2)], D);
    expect(snapshot.currentDays).toBe(0);
    expect(snapshot.lastActiveDate?.equals(day(-2))).toBe(true);
  });

  it("RF-0015 CA-07: depois de um intervalo, recomeça em 1", () => {
    expect(calculateStreak([day(0), day(-2)], D).currentDays).toBe(1);
  });

  it("para no primeiro dia que falta", () => {
    expect(calculateStreak([day(0), day(-1), day(-3)], D).currentDays).toBe(2);
  });

  it("D17: datas futuras ficam fora da conta", () => {
    expect(calculateStreak([day(1), day(0)], D).currentDays).toBe(1);
  });

  it("não depende da ordem de entrada", () => {
    expect(calculateStreak([day(-2), day(0), day(-1)], D).currentDays).toBe(3);
  });

  it("conta 10 dias seguidos como 10", () => {
    const days = Array.from({ length: 10 }, (_, index) => day(-index));
    expect(calculateStreak(days, D).currentDays).toBe(10);
  });
});

describe("buildStreakWeek (Tela Inicial, ODS 1.4)", () => {
  it("monta a semana de segunda a domingo com os dias de estudo, sem marcar o futuro", () => {
    // 2026-12-03 é quinta-feira.
    const today = LocalDate.parse("2026-12-03");
    const studied = ["2026-11-30", "2026-12-01", "2026-12-03", "2026-12-05"].map((value) => LocalDate.parse(value));

    const week = buildStreakWeek(studied, today);

    expect(week.map((day) => day.date.toString())).toEqual([
      "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06",
    ]);
    expect(week.map((day) => day.active)).toEqual([true, true, false, true, false, false, false]);
    expect(week.map((day) => day.isToday)).toEqual([false, false, false, true, false, false, false]);
    expect(week.filter((day) => day.isFuture)).toHaveLength(3);
  });

  it("no domingo, a semana ainda é a que começou na segunda anterior", () => {
    const sunday = LocalDate.parse("2026-12-06");
    expect(buildStreakWeek([], sunday)[0].date.toString()).toBe("2026-11-30");
    expect(buildStreakWeek([], sunday)[6].isToday).toBe(true);
  });
});
