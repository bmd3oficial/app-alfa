import {
  Text,
  View,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Home, Bell, LogOut } from "lucide-react-native";
import { useCallback, useState } from "react";

import styles from "./styles";
import { useAuthStore } from "@/src/store/authStore";
import { Measurement } from "@/src/types/measurement";
import { MeasurementService } from "@/src/services/measurementService";
import Toast from "react-native-toast-message";

export default function HomeScreen() {
  const { user, logout, token } = useAuthStore();
  const router = useRouter();

  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);

  const handleLogout = () => {
    logout();

    Toast.show({
      type: "info",
      text1: "Logout realizado",
      text2: "Você saiu da sua conta com sucesso",
    });

    router.replace("/auth/login");
  };

  useFocusEffect(
    useCallback(() => {
      const fetchMeasurements = async () => {
        setLoading(true);

        if (!token || !user?.id) {
          // Toast.show({
          // type: "error",
          // text1: "Ação não permitida",
          // text2: "Faça login novamente para ver suas medições.",
          // });
          setLoading(false);
          return;
        }

        try {
          const data = await MeasurementService(user.id);
          setMeasurements(data);
        } catch (error) {
          console.error("Erro ao carregar medições:", error);

          Toast.show({
            type: "error",
            text1: "Erro ao buscar dados",
            text2: "Não foi possível carregar suas medições. Tente novamente.",
          });
        } finally {
          setLoading(false);
        }
      };

      fetchMeasurements();
    }, [user])
  );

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
        <Text style={styles.greeting}>Olá, {user?.nome || user?.name}</Text>

        <Text style={styles.sectionTitle}>Suas medições</Text>

        <View style={styles.tableContainer}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, { flex: 0.5 }]}>ID</Text>
            <Text style={[styles.tableHeaderText, { flex: 1 }]}>Data</Text>
            <Text style={[styles.tableHeaderText, { flex: 1.5 }]}>Cliente</Text>
            <Text style={[styles.tableHeaderText, { flex: 1 }]}>Status</Text>
          </View>

          <ScrollView style={styles.tableBody}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size={48} color="#1B222B" />
              </View>
            ) : measurements.length === 0 ? (
              <View style={styles.emptyRow}>
                <Text style={styles.emptyText}>Nenhuma medição encontrada</Text>
              </View>
            ) : (
              measurements.map((measurement) => (
                <TouchableOpacity
                  key={measurement.id}
                  style={styles.tableRow}
                  onPress={() => router.push(`/measurements/${measurement.id}?status=${measurement.status}`)}
                >
                  <Text style={[styles.tableCell, { flex: 0.5 }]}>
                    {measurement.id}
                  </Text>
                  <Text style={[styles.tableCell, { flex: 1 }]}>
                    {new Date(measurement.contract_date).toLocaleDateString(
                      "pt-BR"
                    )}
                  </Text>
                  <Text style={[styles.tableCell, { flex: 1.5 }]} numberOfLines={1}>
                    {measurement.client}
                  </Text>
                  <View style={[styles.tableCell, { flex: 1, flexDirection: 'row', alignItems: 'center' }]}>
                    <View style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: measurement.status === "Em Aberto" ? "#22c55e" : "#eab308",
                      marginRight: 4
                    }} />
                    <Text style={{ fontSize: 11, color: measurement.status === "Em Aberto" ? "#22c55e" : "#eab308" }}>
                      {measurement.status === "Em Aberto" ? "A fazer" : "Enviado"}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      </View>

      <View style={styles.bottomNavigation}>
        <View style={styles.navCard}>
          <TouchableOpacity
            style={[styles.navButton, styles.activeNavButton]}
            onPress={() => router.push("/home")}
            disabled
          >
            <Home color="#FD0544" size={24} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navButton, styles.inactiveNavButton]}
            onPress={() => router.push("/avisos")}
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
