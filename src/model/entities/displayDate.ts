import { LocalDate } from "@/model/entities/localDate";

/**
 * Data e hora das tarefas no formato em que o estudante as vê e o banco as guarda: `dd/mm/aaaa` e
 * `hh:mm` (taskInputValidation). Um só lugar converte esses textos para a Nova tarefa, o Detalhe da
 * tarefa e o "Para hoje" da Tela Inicial.
 */

const pad2 = (value: number): string => String(value).padStart(2, "0");

/** `dd/mm/aaaa` → data, ou `null` se não for uma data completa e válida. */
export function parseDisplayDate(value: string): LocalDate | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  try {
    return LocalDate.parse(`${match[3]}-${match[2]}-${match[1]}`);
  } catch {
    return null;
  }
}

/** Data → `dd/mm/aaaa`. */
export const toDisplayDate = (date: LocalDate): string => `${pad2(date.day)}/${pad2(date.month)}/${date.year}`;

/** `hh:mm` → minutos desde a meia-noite, ou `null`. */
export function parseMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

/** Minutos desde a meia-noite → `hh:mm`. */
export const formatMinutes = (minutes: number): string => `${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}`;
