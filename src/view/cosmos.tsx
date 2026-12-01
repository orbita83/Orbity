import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PlaceholderScreen } from "./components/PlaceholderScreen";
import { themes } from "./theme/tokens";

const theme = themes.cosmic;

const CosmosScreen = () => (
  <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
    <PlaceholderScreen
      title="Cosmos"
      message="Sua jornada pelo Cosmos será apresentada aqui futuramente."
    />
  </SafeAreaView>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.surface },
});

export default CosmosScreen;
