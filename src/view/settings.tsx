import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { OrbitBackground } from "./components/OrbitBackground";
import { EditProfileNameModal } from "./components/EditProfileNameModal";
import { MaterialSymbol } from "./components/MaterialSymbol";
import { PrimaryButton } from "./components/PrimaryButton";
import { ProfileCosmosCard } from "./components/ProfileCosmosCard";
import { ProfileHeaderCard } from "./components/ProfileHeaderCard";
import { ProfileMetricsCard } from "./components/ProfileMetricsCard";
import { ProfileShortcutItem } from "./components/ProfileShortcutItem";
import { RedeemCodeCard } from "./components/RedeemCodeCard";
import { SafeInputArea } from "./components/SafeInputArea";
import { ScreenHeader } from "./components/ScreenHeader";
import { themes } from "./theme/tokens";
import { useProfileViewModel, type ProfileActions, type ProfileState } from "../viewmodel/useProfileViewModel";
import { useRedeemCodeViewModel, type RedeemCodeActions, type RedeemCodeState } from "../viewmodel/useRedeemCodeViewModel";
import { useSettingsViewModel, type SettingsActions, type SettingsState } from "../viewmodel/useSettingsViewModel";

type SettingsViewModel = SettingsState & SettingsActions;
type ProfileViewModel = ProfileState & ProfileActions;
type RedeemCodeViewModel = RedeemCodeState & RedeemCodeActions;

export type SettingsScreenProps = {
  /** Privacidade e navegação da tela. */
  viewModel?: SettingsViewModel;
  /** Perfil: nome, jornada, cosmos, atalhos e ajuda (#379). */
  profileViewModel?: ProfileViewModel;
  /** Campo de código especial; sem ele, a seção "Código" não aparece. */
  codeViewModel?: RedeemCodeViewModel;
};

const SettingsContent = ({
  viewModel,
  profileViewModel: profile,
  codeViewModel: redeem,
}: Required<Omit<SettingsScreenProps, "codeViewModel">> & Pick<SettingsScreenProps, "codeViewModel">) => (
  <SafeAreaView style={styles.screen}>
    <OrbitBackground />
    <ScreenHeader title="Configurações" backLabel="Voltar ao início" onBack={viewModel.handleReturn} />
    {/* O campo de código sobe junto com o teclado (WCAG 2.4.11), como nos outros formulários. */}
    <SafeInputArea>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={styles.profileSection}>
        {profile.error ? (
          <View style={styles.errorContainer}>
            <MaterialSymbol name="error" filled color={theme.color.error} size={theme.space.lg} />
            <Text style={styles.errorText} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {profile.error}
            </Text>
            <PrimaryButton
              label="Tentar novamente"
              accessibilityHint="Tentar carregar o perfil novamente"
              onPress={() => { profile.clearError(); void profile.loadProfile(); }}
              theme={theme}
            />
          </View>
        ) : null}
        <ProfileHeaderCard
          name={profile.name}
          loading={profile.loading}
          onEditPress={profile.openEditNameModal}
          theme={theme}
        />
        <ProfileMetricsCard metrics={profile.profile} loading={profile.loading} theme={theme} />
        {!profile.loading && profile.profile?.cosmos ? (
          <ProfileCosmosCard cosmos={profile.profile.cosmos} onPress={profile.handleOpenCosmos} theme={theme} />
        ) : null}
      </View>

      <View style={styles.section}>
        <Text allowFontScaling accessibilityRole="header" style={styles.sectionTitle}>Atalhos</Text>
        <ProfileShortcutItem
          icon="emoji_events"
          title="Conquistas"
          description="Acompanhe suas conquistas"
          value={profile.profile ? `${profile.profile.achievementsCount} de ${profile.profile.achievementsTotal}` : undefined}
          onPress={profile.handleOpenAchievements}
          loading={profile.loading}
          theme={theme}
        />
        <ProfileShortcutItem
          icon="category"
          title="Categorias"
          description="Organize suas categorias de estudo"
          value={profile.profile ? String(profile.profile.categoriesCount) : undefined}
          onPress={profile.handleOpenCategories}
          loading={profile.loading}
          theme={theme}
        />
      </View>

      {redeem ? (
        <View style={styles.section}>
          <Text allowFontScaling accessibilityRole="header" style={styles.sectionTitle}>Código</Text>
          <RedeemCodeCard
            code={redeem.code}
            applying={redeem.applying}
            error={redeem.error}
            statusText={redeem.statusText}
            onChangeCode={redeem.setCode}
            onSubmit={() => { void redeem.submit(); }}
            theme={theme}
          />
        </View>
      ) : null}

      <View style={styles.section}>
        <Text allowFontScaling accessibilityRole="header" style={styles.sectionTitle}>Ajuda e privacidade</Text>
        <ProfileShortcutItem
          icon="help_outline"
          title="Como funciona?"
          description="Rever a apresentação do Orbity"
          onPress={profile.handleOpenHelp}
          theme={theme}
        />
        <ProfileShortcutItem
          icon="shield"
          title="Política de privacidade"
          description="Abre a política no navegador externo. Requer conexão com a internet."
          external
          busy={viewModel.openingPolicy}
          onPress={() => { void viewModel.handleOpenPrivacyPolicy(); }}
          theme={theme}
        />
        {viewModel.openingPolicy ? <Text accessibilityLiveRegion="polite" style={styles.body}>Abrindo o navegador…</Text> : null}
        {viewModel.error ? (
          <View accessibilityLiveRegion="polite" style={styles.policyError}>
            <Text accessibilityRole="alert" style={styles.body}>{viewModel.error}</Text>
            <Text selectable style={styles.address}>{viewModel.policyUrl}</Text>
          </View>
        ) : null}
      </View>
    </ScrollView>
    </SafeInputArea>

    <EditProfileNameModal
      visible={profile.isEditingName}
      name={profile.nameInput}
      saving={profile.saving}
      validationError={profile.validationError}
      onChangeName={profile.setNameInput}
      onSave={profile.saveName}
      onClose={profile.closeEditNameModal}
      theme={theme}
    />
  </SafeAreaView>
);

const SettingsConnected = () => {
  const [state, actions] = useSettingsViewModel();
  const [profileState, profileActions] = useProfileViewModel();
  const [codeState, codeActions] = useRedeemCodeViewModel();
  return (
    <SettingsContent
      viewModel={{ ...state, ...actions }}
      profileViewModel={{ ...profileState, ...profileActions }}
      codeViewModel={{ ...codeState, ...codeActions }}
    />
  );
};

const SettingsScreen = ({ viewModel, profileViewModel, codeViewModel }: SettingsScreenProps) => viewModel && profileViewModel
  ? <SettingsContent viewModel={viewModel} profileViewModel={profileViewModel} codeViewModel={codeViewModel} />
  : <SettingsConnected />;

export default SettingsScreen;

const theme = themes.cosmic;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
  content: { padding: theme.space.md, paddingBottom: theme.space.lg, gap: theme.space.lg },
  section: { gap: theme.space.sm },
  profileSection: { gap: theme.space.md },
  sectionTitle: { ...theme.font["card-title"], color: theme.color["on-surface"] },
  body: { ...theme.font.body, color: theme.color["on-surface"] },
  address: { ...theme.font["body-sm"], color: theme.color["on-surface-variant"] },
  policyError: { gap: theme.primitive["space-4"] },
  errorContainer: {
    gap: theme.space.sm, backgroundColor: theme.color["surface-variant"],
    borderRadius: theme.radius.md, borderColor: theme.color.error,
    borderWidth: theme.divider.width, padding: theme.space.md,
  },
  errorText: { ...theme.font.label, color: theme.color["on-surface"] },
});
