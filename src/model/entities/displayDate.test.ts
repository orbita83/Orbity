import { formatMinutes, parseDisplayDate, parseMinutes, toDisplayDate } from "@/model/entities/displayDate";
import { LocalDate } from "@/model/entities/localDate";

describe("displayDate", () => {
  it("converte dd/mm/aaaa nos dois sentidos", () => {
    const date = parseDisplayDate("05/12/2026");
    expect(date?.toString()).toBe("2026-12-05");
    expect(toDisplayDate(LocalDate.parse("2026-01-09"))).toBe("09/01/2026");
  });

  it("recusa datas incompletas ou que não existem", () => {
    expect(parseDisplayDate("")).toBeNull();
    expect(parseDisplayDate("5/12/2026")).toBeNull();
    expect(parseDisplayDate("31/02/2026")).toBeNull();
  });

  it("converte hh:mm em minutos e de volta", () => {
    expect(parseMinutes("08:30")).toBe(510);
    expect(parseMinutes("24:00")).toBeNull();
    expect(parseMinutes("8:30")).toBeNull();
    expect(formatMinutes(510)).toBe("08:30");
    expect(formatMinutes(23 * 60 + 59)).toBe("23:59");
  });
});
