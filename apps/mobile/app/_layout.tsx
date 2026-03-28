import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import Toast from "react-native-toast-message";
import { toastConfig } from "../components/CustomToast";

import * as SplashScreen from "expo-splash-screen";
import { logger } from "../src/utils/logger";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontsError] = useFonts({
    "Poppins-Bold": require("../assets/fonts/Poppins-Bold.ttf"),
    "Poppins-Italic": require("../assets/fonts/Poppins-Italic.ttf"),
    "Poppins-Medium": require("../assets/fonts/Poppins-Medium.ttf"),
    "Poppins-Regular": require("../assets/fonts/Poppins-Regular.ttf"),
    "Poppins-SemiBold": require("../assets/fonts/Poppins-SemiBold.ttf"),
  });

  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        if (fontsLoaded || fontsError) {
          await SplashScreen.hideAsync();
          setAppReady(true);
        }
      } catch (e) {
        logger.warn("Erro ao esconder splash screen:", e);
        setAppReady(true); // Continuar mesmo com erro
      }
    }

    void prepare();
  }, [fontsLoaded, fontsError]);

  // Mostrar erro se fontes não carregarem
  if (fontsError) {
    logger.error("Erro ao carregar fontes:", fontsError);
    // Continuar mesmo assim - app vai usar fontes do sistema
  }

  // Aguardar fontes carregarem
  if (!appReady) {
    return null;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#1B222B" }}>
      <Stack
        initialRouteName="index"
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          animationDuration: 100,
          contentStyle: { backgroundColor: "#1B222B" },
        }}
      >
        <Stack.Screen
          name="auth/login"
          options={{
            animation: "fade",
            animationDuration: 200,
            contentStyle: { backgroundColor: "#1B222B" },
          }}
        />
        <Stack.Screen
          name="auth/forgot-password"
          options={{
            animation: "slide_from_right",
            animationDuration: 150,
            contentStyle: { backgroundColor: "#1B222B" },
          }}
        />
        <Stack.Screen
          name="home/index"
          options={{
            animation: "slide_from_left",
            animationDuration: 200,
            contentStyle: { backgroundColor: "#1B222B" },
          }}
        />
        <Stack.Screen
          name="avisos/index"
          options={{
            animation: "slide_from_right",
            animationDuration: 100,
            contentStyle: { backgroundColor: "#1B222B" },
          }}
        />
        <Stack.Screen
          name="measurements/[id]"
          options={{
            animation: "slide_from_bottom",
            animationDuration: 150,
            contentStyle: { backgroundColor: "#1B222B" },
          }}
        />
      </Stack>

      <StatusBar style="light" />

      <Toast config={toastConfig} />
    </SafeAreaView>
  );
}
