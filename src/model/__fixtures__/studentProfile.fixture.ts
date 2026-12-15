import type { StudentProfile } from "../entities/studentProfile";

/**
 * Fixture padrão imutável de perfil de estudante para testes.
 */
export const mockStudentProfile: Readonly<StudentProfile> = Object.freeze({
  id: "student-1",
  name: "Alex Silva",
  streakDays: 12,
  achievementsCount: 5,
  achievementsTotal: 17,
  studyMinutes: 2520,
  litStars: 8,
  categoriesCount: 6,
  cosmos: Object.freeze({
    worldName: "Observatório de Índigo",
    constellationName: "Lyra",
    constellationLit: 3,
    constellationTotal: 5,
  }),
});

/**
 * Fábrica de fixtures de perfil de estudante com capacidade de personalização.
 */
export function createStudentProfileFixture(
  overrides?: Partial<StudentProfile>,
): StudentProfile {
  return Object.freeze({
    ...mockStudentProfile,
    ...overrides,
  });
}
