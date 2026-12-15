import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { cosmicColors, themes, type OrbityTheme } from "../theme/tokens";
import { MaterialSymbol, type MaterialSymbolName } from "./MaterialSymbol";

/** Linhas visíveis do campo de várias linhas antes de rolar. */
const MULTILINE_ROWS = 3;

export type TextFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  /** Marca o rótulo com "(obrigatório)" ou "(opcional)". */
  requirement?: "required" | "optional";
  /** Mensagem de erro; quando presente, aparece com ícone e o valor digitado é mantido. */
  error?: string | null;
  helper?: string;
  multiline?: boolean;
  onSubmitEditing?: () => void;
  keyboardType?: TextInputProps["keyboardType"];
  readonly autoComplete?: TextInputProps["autoComplete"];
  maxLength?: TextInputProps["maxLength"];
  /** Códigos e siglas: maiúsculas automáticas. */
  autoCapitalize?: TextInputProps["autoCapitalize"];
  autoCorrect?: boolean;
  /** Abre o teclado ao aparecer: só quando o campo surge por um toque do estudante. */
  autoFocus?: boolean;
  /** "submit" mantém o teclado aberto ao confirmar, para digitar vários itens seguidos. */
  submitBehavior?: TextInputProps["submitBehavior"];
  testID?: string;
  /** Botão acessório à direita do campo (ex.: abrir seletor de data/hora sem impedir digitação). */
  trailingIcon?: MaterialSymbolName;
  trailingLabel?: string;
  onTrailingPress?: () => void;
  /** Tema do campo; o padrão é o cósmico, o das telas do app. */
  theme?: OrbityTheme;
};

const REQUIREMENT_LABEL = { required: "(obrigatório)", optional: "(opcional)" } as const;

/** Campo de texto do ODS (campos-formulario.md): rótulo visível, foco de 2 dp e erro com ícone. */
export const TextField = ({
  label,
  value,
  onChangeText,
  placeholder,
  requirement,
  error,
  helper,
  multiline = false,
  onSubmitEditing,
  keyboardType,
  autoComplete,
  maxLength,
  autoCapitalize,
  autoCorrect,
  autoFocus,
  submitBehavior,
  testID,
  trailingIcon,
  trailingLabel,
  onTrailingPress,
  theme = themes.cosmic,
}: TextFieldProps) => {
  const styles = createStyles(theme);
  // Placeholder e ícone acessório: o tom das telas no tema cósmico; nos outros, o papel do próprio tema,
  // para o contraste ser medido contra o fundo do mesmo tema (ACE-1).
  const mutedColor = theme === themes.cosmic ? cosmicColors.inactive : theme.color["on-surface-variant"];
  const [focused, setFocused] = useState(false);
  const accessibleLabel = requirement ? `${label}, ${REQUIREMENT_LABEL[requirement]}` : label;
  const hasTrailing = Boolean(trailingIcon && onTrailingPress);

  const inputNode = (
    <TextInput
      testID={testID}
      accessibilityLabel={accessibleLabel}
      accessibilityHint={error ?? helper}
      aria-invalid={Boolean(error)}
      allowFontScaling
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={mutedColor}
      multiline={multiline}
      numberOfLines={multiline ? MULTILINE_ROWS : 1}
      textAlignVertical={multiline ? "top" : "center"}
      onSubmitEditing={onSubmitEditing}
      keyboardType={keyboardType}
      autoComplete={autoComplete}
      maxLength={maxLength}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      autoFocus={autoFocus}
      submitBehavior={submitBehavior}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        hasTrailing ? styles.fieldInline : styles.field,
        multiline && styles.multiline,
        !hasTrailing && focused && styles.focused,
      ]}
    />
  );

  return (
    <View style={styles.group}>
      <Text allowFontScaling style={styles.label}>
        {label}
        {requirement ? <Text style={styles.requirement}> {REQUIREMENT_LABEL[requirement]}</Text> : null}
      </Text>
      {hasTrailing && trailingIcon ? (
        <View style={[styles.fieldRow, focused && styles.focused]}>
          {inputNode}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={trailingLabel ?? label}
            onPress={onTrailingPress}
            style={({ pressed }) => [styles.trailingButton, pressed && styles.trailingPressed]}
          >
            <MaterialSymbol name={trailingIcon} color={mutedColor} size={theme.navbar.iconSize} />
          </Pressable>
        </View>
      ) : (
        inputNode
      )}
      {error ? (
        <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.message}>
          <MaterialSymbol name="error" filled color={theme.color.error} size={theme.navbar.iconSize} />
          <Text allowFontScaling style={styles.errorText}>
            {error}
          </Text>
        </View>
      ) : helper ? (
        <Text allowFontScaling style={styles.helper}>
          {helper}
        </Text>
      ) : null}
    </View>
  );
};

const createStyles = (theme: OrbityTheme) => StyleSheet.create({
  group: { gap: theme.space.sm },
  label: { ...theme.font.label, color: theme.color["on-surface-variant"] },
  requirement: { color: theme.color["on-surface-variant"] },
  field: {
    ...theme.font.body,
    minHeight: theme.target.minSize,
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.sm,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.color["surface-variant"],
    color: theme.color["on-surface"],
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: theme.target.minSize,
    borderRadius: theme.radius.md,
    borderWidth: theme.border.widthThin,
    borderColor: theme.color["border-control"],
    backgroundColor: theme.color["surface-variant"],
    overflow: "hidden",
  },
  fieldInline: {
    ...theme.font.body,
    flex: 1,
    minWidth: 0,
    minHeight: theme.target.minSize,
    paddingLeft: theme.space.md,
    paddingRight: theme.primitive["space-4"],
    paddingVertical: theme.space.sm,
    color: theme.color["on-surface"],
  },
  trailingButton: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: "center",
    justifyContent: "center",
  },
  trailingPressed: { opacity: theme.motion.opacityPressed },
  multiline: { minHeight: theme.font.body.lineHeight * MULTILINE_ROWS + theme.space.md * 2 },
  focused: { borderWidth: theme.focus.ringWidth, borderColor: theme.color.focus },
  message: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  errorText: { ...theme.font.label, color: theme.color["on-surface"], flex: 1 },
  helper: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
});
