import "expo-router/entry";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import "react-native-edge-to-edge";

export default function App() {
  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "bottom", "left", "right"]}
    >
      <Text style={{ color: "white" }}>
        Open up App.tsx to start working on your app!
      </Text>
      <StatusBar style="light" translucent backgroundColor="transparent" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1B222B",
    alignItems: "center",
    justifyContent: "center",
  },
});
