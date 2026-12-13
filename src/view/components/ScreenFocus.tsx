import { createContext, useContext, type ReactNode } from "react";

const ScreenFocusContext = createContext(true);

export type ScreenFocusProviderProps = {
  /** A tela está em foco (é a aba visível). */
  focused: boolean;
  children: ReactNode;
};

/**
 * Diz às partes da tela se ela está em foco (#397). As abas continuam montadas fora de foco; com isso, o
 * céu e o planeta animados param de desenhar quadros quando a tela não está à vista. Quem fornece o valor
 * é o layout das rotas; fora dele (testes e Storybook), a tela conta como em foco.
 */
export const ScreenFocusProvider = ({ focused, children }: ScreenFocusProviderProps) => (
  <ScreenFocusContext.Provider value={focused}>{children}</ScreenFocusContext.Provider>
);

/** `true` enquanto a tela que contém o componente está em foco. */
export const useScreenFocused = (): boolean => useContext(ScreenFocusContext);
