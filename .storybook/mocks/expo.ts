/**
 * Pacote `expo` no Storybook (#403). O `expo` de verdade instala o runtime do Expo ao ser importado
 * (`Expo.fx` e `winter/runtime`), que usa `require` e quebra no navegador. Os módulos nativos do app
 * (notificações, SQLite, áudio) só precisam das classes e utilitários do `expo-modules-core`, que este
 * desvio reexporta sem o runtime.
 */
export {
  CodedError,
  EventEmitter,
  NativeModule,
  PermissionStatus,
  Platform,
  SharedObject,
  SharedRef,
  UnavailabilityError,
  createPermissionHook,
  createSnapshotFriendlyRef,
  installOnUIRuntime,
  registerWebModule,
  reloadAppAsync,
  requireNativeModule,
  requireNativeViewManager as requireNativeView,
  requireOptionalNativeModule,
  useReleasingSharedObject,
  useReleasingSharedObjectWithLifecycle,
  uuid,
} from "expo-modules-core";
export type { EventSubscription, PermissionResponse } from "expo-modules-core";
export { useEvent, useEventListener } from "expo/build/hooks/useEvent";

/** No Storybook o app nunca roda dentro do Expo Go. */
export const isRunningInExpoGo = (): boolean => false;
export const getExpoGoProjectConfig = (): null => null;
export const disableErrorHandling = (): void => undefined;
export const registerRootComponent = (): void => undefined;
