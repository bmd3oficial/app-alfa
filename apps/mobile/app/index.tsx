import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { useAuthStore } from "@/src/store/authStore";
import { logger } from "@/src/utils/logger";

export default function SplashScreen(): React.JSX.Element {
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const initializeApp = async () => {
      try {
        await useAuthStore.getState().loadStoredAuth();

        // Aguardar 500ms adicional para garantir que o estado foi atualizado
        await new Promise(resolve => setTimeout(resolve, 500));

        if (!isMounted) return; // Componente foi desmontado

        setIsReady(true);
      } catch (error) {
        logger.error("Erro ao inicializar app:", error);

        if (!isMounted) return;

        setIsReady(true);
      }
    };

    void initializeApp();

    return () => {
      isMounted = false; // Cleanup
    };
  }, []);

  useEffect(() => {
    if (!isReady) return;

    const user = useAuthStore.getState().user;

    if (user) {
      router.replace("/home");
    } else {
      router.replace("/auth/login");
    }
  }, [isReady, router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={"#FEFEFE"} size={82} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: "100%",
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1B222B",
  },
});
