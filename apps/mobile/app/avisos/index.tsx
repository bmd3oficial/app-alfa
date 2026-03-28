import { Text, View, TouchableOpacity, Image, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { Home, Bell, LogOut, TriangleAlert } from "lucide-react-native";
import Toast from "react-native-toast-message";

import styles from "./styles";
import { useAuthStore } from "@/src/store/authStore";

export default function AvisosScreen() {
  const { logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    logout();

    Toast.show({
      type: "info",
      text1: "Logout realizado",
      text2: "Você saiu da sua conta com sucesso",
    });

    router.replace("/auth/login");
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Image
          source={require("../../assets/images/alfa-logo-reduzida.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Avisos</Text>

        <View style={styles.tableContainer}>
          <View style={styles.tableHeader}>
            <Text style={styles.tableHeaderText}>Data</Text>
            <Text style={styles.tableHeaderText}>Remetente</Text>
            <Text style={styles.tableHeaderText}>Detalhe</Text>
          </View>

          {/* <ScrollView style={styles.tableBody}>
            <TouchableOpacity style={styles.tableRow}>
              <Text style={styles.tableCell}>17/08/2025</Text>
              <Text style={styles.tableCell}>Anderson Spider</Text>
              <Text style={styles.tableCell}>Informação</Text>
            </TouchableOpacity>
          </ScrollView> */}

          <ScrollView
            style={styles.tableBody}
            contentContainerStyle={styles.emptyStateContainer}
          >
            <View style={{ alignItems: "center", gap: 12 }}>
              <TriangleAlert size={64} color="#666" />
              <Text style={styles.emptyStateText}>
                Estamos trabalhando nessa funcionalidade
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>

      <View style={styles.bottomNavigation}>
        <View style={styles.navCard}>
          <TouchableOpacity
            style={[styles.navButton, styles.inactiveNavButton]}
            onPress={() => router.push("/home")}
          >
            <Home color="#FD0544" size={24} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.navButton, styles.activeNavButton]}
            onPress={() => router.push("/avisos")}
            disabled
          >
            <Bell color="#FD0544" size={24} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.navButton, styles.inactiveNavButton]}
            onPress={handleLogout}
          >
            <LogOut color="#FD0544" size={24} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
