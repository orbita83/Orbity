import { LocalDate } from "@/model/entities/localDate";
import { HOME_COPY, PUNITIVE_TERMS, formatCopy, formatHomeDate, greetingFor, joinNames, streakUnit } from "@/view/homeCopy";

describe("textos da Tela Inicial", () => {
  it("RNF-0002 e D22: nenhum texto usa termo punitivo", () => {
    for (const text of Object.values(HOME_COPY)) {
      for (const term of PUNITIVE_TERMS) {
        expect(text.toLocaleLowerCase("pt-BR")).not.toContain(term);
      }
    }
  });

  it("formata os marcadores", () => {
    expect(formatCopy("progress.percent", { percent: 4 })).toBe("4%");
    expect(formatCopy("progress.value", { completed: 3, total: 30 })).toBe("3 de 30 atividades concluídas");
  });

  it("usa singular só para 1 dia", () => {
    expect(streakUnit(1)).toBe("dia de sequência");
    expect(streakUnit(0)).toBe("dias de sequência");
    expect(streakUnit(12)).toBe("dias de sequência");
  });

  it("saudação pela hora local, com o nome quando houver", () => {
    expect(greetingFor("2026-12-03T08:00:00-03:00", "Ana")).toBe("Bom dia, Ana");
    expect(greetingFor("2026-12-03T13:00:00", null)).toBe("Boa tarde");
    expect(greetingFor("2026-12-03T22:00:00", null)).toBe("Boa noite");
    expect(greetingFor("2026-12-03T03:00:00", null)).toBe("Boa noite");
  });

  it("data por extenso e lista de dias em pt-BR", () => {
    expect(formatHomeDate(LocalDate.parse("2026-12-03"))).toBe("Quinta-feira, 3 de dezembro");
    expect(joinNames(["segunda"])).toBe("segunda");
    expect(joinNames(["segunda", "terça", "quinta"])).toBe("segunda, terça e quinta");
  });
});
