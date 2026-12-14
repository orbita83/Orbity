import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { container, resolveUseCase } from "@/di/container";
import type { StudentProfile } from "@/model/entities/studentProfile";
import { DomainError, ValidationError } from "@/model/errors";
import type { IProfileUseCases } from "@/usecase/iProfileUseCases";

/**
 * Representação do estado observável da tela de Perfil.
 */
export type ProfileState = {
  readonly profile: StudentProfile | null;
  /**
   * Nome do estudante. Fica separado de `profile` para o nome salvo aparecer mesmo quando as métricas
   * não carregaram (`profile` nulo depois de uma falha).
   */
  readonly name: string;
  readonly loading: boolean;
  readonly saving: boolean;
  readonly error: string | null;
  readonly validationError: string | null;
  readonly isEditingName: boolean;
  readonly nameInput: string;
};

/**
 * Ações disparadas pela interface de usuário na tela de Perfil.
 */
export type ProfileActions = {
  readonly loadProfile: () => Promise<void>;
  readonly openEditNameModal: () => void;
  readonly closeEditNameModal: () => void;
  readonly setNameInput: (name: string) => void;
  readonly saveName: () => Promise<boolean>;
  readonly clearError: () => void;
  /** Abre o atalho Conquistas. */
  readonly handleOpenAchievements: () => void;
  /** Abre o atalho Categorias. */
  readonly handleOpenCategories: () => void;
  /** Abre o Cosmos pelo cartão "Seu cosmos". */
  readonly handleOpenCosmos: () => void;
  /** Reabre a apresentação ("Como funciona?"); ao sair dela, o estudante volta a Configurações. */
  readonly handleOpenHelp: () => void;
};

/**
 * Hook de apresentação do perfil (seção "Meu perfil" de Configurações), responsável por gerenciar
 * estados de identificação, carregamento, erros e o fluxo de edição do nome do estudante.
 */
export function useProfileViewModel(
  overrideUseCase?: IProfileUseCases,
): [ProfileState, ProfileActions] {
  const useCase = resolveUseCase(overrideUseCase, container.useCases.profile);

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [name, setName] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [nameInput, setNameInput] = useState<string>("");

  const loadProfile = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const data = await useCase.getProfile();
      setProfile(data);
      setName(data.name);
    } catch (err: unknown) {
      setError(
        err instanceof DomainError
          ? err.message
          : "Não foi possível carregar os dados do perfil.",
      );
    } finally {
      setLoading(false);
    }
  }, [useCase]);

  // Carrega ao ganhar foco: na primeira abertura e ao voltar para a aba, para a sequência
  // refletir o que mudou em Tarefas e Rotinas. Depois da primeira carga, atualiza sem esqueleto.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const fetchProfile = async (): Promise<void> => {
        try {
          const data = await useCase.getProfile();
          if (isActive) {
            setProfile(data);
            setName(data.name);
            setError(null);
          }
        } catch (err: unknown) {
          if (isActive) {
            setError(
              err instanceof DomainError
                ? err.message
                : "Não foi possível carregar os dados do perfil.",
            );
          }
        } finally {
          if (isActive) {
            setLoading(false);
          }
        }
      };

      void fetchProfile();

      return () => {
        isActive = false;
      };
    }, [useCase]),
  );

  const openEditNameModal = useCallback((): void => {
    setNameInput(name);
    setValidationError(null);
    setIsEditingName(true);
  }, [name]);

  const closeEditNameModal = useCallback((): void => {
    setIsEditingName(false);
    setValidationError(null);
  }, []);

  const handleSetNameInput = useCallback((value: string): void => {
    setNameInput(value);
    setValidationError(null);
  }, []);

  const saveName = useCallback(async (): Promise<boolean> => {
    setSaving(true);
    setValidationError(null);
    try {
      const { name: savedName } = await useCase.updateName(nameInput);
      // O nome muda; as métricas já apresentadas continuam valendo. Sem métricas, o nome aparece mesmo assim.
      setName(savedName);
      setProfile((current) => (current ? { ...current, name: savedName } : current));
      setIsEditingName(false);
      return true;
    } catch (err: unknown) {
      if (err instanceof ValidationError) {
        setValidationError(err.message);
      } else if (err instanceof DomainError) {
        setError(err.message);
      } else {
        setError("Não foi possível atualizar o nome do perfil.");
      }
      return false;
    } finally {
      setSaving(false);
    }
  }, [nameInput, useCase]);

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  const handleOpenAchievements = useCallback((): void => {
    // `from` explícito: Conquistas também abre pelo troféu do Início (`from=home`).
    router.navigate({ pathname: "/achievements", params: { from: "settings" } });
  }, []);

  const handleOpenCategories = useCallback((): void => {
    router.navigate("/categories");
  }, []);

  const handleOpenCosmos = useCallback((): void => {
    router.navigate("/cosmos");
  }, []);

  const handleOpenHelp = useCallback((): void => {
    router.navigate({ pathname: "/onboarding", params: { from: "settings" } });
  }, []);

  return [
    {
      profile,
      name,
      loading,
      saving,
      error,
      validationError,
      isEditingName,
      nameInput,
    },
    {
      loadProfile,
      openEditNameModal,
      closeEditNameModal,
      setNameInput: handleSetNameInput,
      saveName,
      clearError,
      handleOpenAchievements,
      handleOpenCategories,
      handleOpenCosmos,
      handleOpenHelp,
    },
  ];
}
