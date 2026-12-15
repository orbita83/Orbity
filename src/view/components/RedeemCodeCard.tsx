import { StyleSheet, Text, View } from "react-native";
import { cosmicBorders, cosmicColors, themes, type OrbityTheme } from "../theme/tokens";
import { MaterialSymbol } from "./MaterialSymbol";
import { PrimaryButton } from "./PrimaryButton";
import { TextField } from "./TextField";

/** Tamanho máximo aceito no campo; os códigos do app são bem menores. */
const MAX_CODE_LENGTH = 40;

export type RedeemCodeCardProps = {
  readonly code: string;
  readonly applying?: boolean;
  readonly error?: string | null;
  /** Aviso de que a visualização dos astros está ativa e até quando. */
  readonly statusText?: string | null;
  readonly onChangeCode: (value: string) => void;
  readonly onSubmit: () => void;
  readonly theme?: OrbityTheme;
};

/**
 * Campo para digitar um código especial em Configurações. Aplicar é sempre uma ação explícita
 * (botão ou "enviar" do teclado); com o campo vazio o botão fica desabilitado.
 */
export const RedeemCodeCard = ({
  code,
  applying = false,
  error = null,
  statusText = null,
  onChangeCode,
  onSubmit,
  theme = themes.cosmic,
}: RedeemCodeCardProps) => {
  const styles = createStyles(theme);
  const empty = code.trim() === "";
  return (
    <View style={styles.card}>
      <TextField
        label="Código"
        value={code}
        onChangeText={(value) => onChangeCode(value.slice(0, MAX_CODE_LENGTH))}
        placeholder="Digite o código"
        helper="Tem um código? Digite aqui para liberar um recurso especial."
        error={error}
        maxLength={MAX_CODE_LENGTH}
        theme={theme}
        autoCapitalize="characters"
        autoCorrect={false}
        onSubmitEditing={applying || empty ? undefined : onSubmit}
      />
      <PrimaryButton
        theme={theme}
        label={applying ? "Aplicando..." : "Aplicar código"}
        accessibilityHint="Aplica o código digitado"
        disabled={applying || empty}
        busy={applying}
        onPress={onSubmit}
      />
      {statusText ? (
        <View accessible accessibilityLiveRegion="polite" style={styles.status}>
          <MaterialSymbol name="check_circle" filled color={theme.color.success} size={theme.navbar.iconSize} />
          <Text allowFontScaling style={styles.statusText}>
            {statusText}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const createStyles = (theme: OrbityTheme) =>
  StyleSheet.create({
    card: {
      gap: theme.space.md,
      padding: theme.space.md,
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.widthThin,
      // No tema cósmico (o das telas) mantém o cartão dos outros blocos do Perfil; nos demais, usa os
      // papéis do próprio tema, para o texto e o fundo nunca vierem de temas diferentes (ACE-1).
      borderColor: theme === themes.cosmic ? cosmicBorders.card : theme.color["border-subtle"],
      backgroundColor: theme === themes.cosmic ? cosmicColors.card : theme.color["surface-variant"],
    },
    status: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
    statusText: { ...theme.font.body, flex: 1, color: theme.color["on-surface"] },
  });
