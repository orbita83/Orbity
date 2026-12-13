import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { LocalDate } from "@/model/entities/localDate";
import { buildStreakWeek } from "@/model/entities/streak";
import { StreakWeekCard, type StreakWeekProgress } from "@/view/components/StreakWeekCard";
import { HOME_COPY } from "@/view/homeCopy";
import { themes } from "@/view/theme/tokens";

const theme = themes.cosmic;
// Quinta-feira, 3 de dezembro de 2026: estudou terça, quarta e quinta.
const today = LocalDate.parse("2026-12-03");
const week = buildStreakWeek([today, today.addDays(-1), today.addDays(-2)], today);
const progress: StreakWeekProgress = {
  ratio: 0.2,
  percent: "20%",
  count: "1 de 5",
  unit: "concluídas",
  message: "A poeira estelar de hoje já é sua.",
  accessibilityLabel: "Seu progresso: 1 de 5 atividades concluídas. A poeira estelar de hoje já é sua.",
};

describe("StreakWeekCard (#380)", () => {
  it("mostra a semana com três letras e troca o dia de hoje por \"Hoje\"", async () => {
    await render(<StreakWeekCard days={3} week={week} reduceMotion />);

    for (const day of ["Seg", "Ter", "Qua", "Sex", "Sáb", "Dom"]) expect(screen.getByText(day)).toBeTruthy();
    expect(screen.queryByText("Qui")).toBeNull();
    expect(screen.getByText(HOME_COPY["streak.today"])).toBeTruthy();
  });

  it("marca hoje com contorno em color.focus e fundo color.action-subtle, além do peso da fonte", async () => {
    await render(<StreakWeekCard days={3} week={week} reduceMotion />);

    const label = screen.getByText(HOME_COPY["streak.today"]);
    expect(StyleSheet.flatten(label.props.style).fontWeight).toBe(theme.font.title.fontWeight);
    // Sobe até a coluna do dia: o primeiro ancestral com contorno.
    let node = label.parent;
    while (node && !StyleSheet.flatten(node.props.style)?.borderColor) node = node.parent;
    const column = StyleSheet.flatten(node?.props.style);
    expect(column.borderColor).toBe(theme.color.focus);
    expect(column.backgroundColor).toBe(theme.color["action-subtle"]);
  });

  it("com o progresso, mostra o anel compacto, a contagem e o convite, e soma tudo ao rótulo do card", async () => {
    await render(<StreakWeekCard days={3} week={week} reduceMotion progress={progress} />);

    // O anel é decorativo (fora do leitor de tela); a porcentagem também está no rótulo do card.
    expect(screen.getByText("20%", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("1 de 5")).toBeTruthy();
    expect(screen.getByText("concluídas")).toBeTruthy();
    expect(screen.getByText(progress.message)).toBeTruthy();
    expect(
      screen.getByLabelText(
        "3 dias de sequência. Sua semana: estudou terça, quarta e quinta. Hoje é quinta. " + progress.accessibilityLabel,
      ),
    ).toBeTruthy();
  });

  it("sem o progresso, o card fica só com a sequência e a semana", async () => {
    await render(<StreakWeekCard days={3} week={week} reduceMotion />);

    expect(screen.queryByText("20%", { includeHiddenElements: true })).toBeNull();
    expect(screen.getByLabelText("3 dias de sequência. Sua semana: estudou terça, quarta e quinta. Hoje é quinta.")).toBeTruthy();
  });
});
