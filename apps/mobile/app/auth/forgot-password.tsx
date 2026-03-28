import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import styles from "./forgot-password.styles";

export default function ForgotPasswordScreen() {
  const handleVoltar = () => {
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ChevronLeft color="#FEFEFE" size={24} />
          </TouchableOpacity>
          <Image
            source={require("../../assets/images/alfa-logo-reduzida.png")}
            style={styles.headerLogo}
          />
        </View>

        <Text style={styles.title}>Recuperação de senha</Text>
        <Text style={styles.description}>
          Por motivos de segurança, a redefinição da sua senha é realizada
          diretamente pela nossa equipe de suporte.
        </Text>
        <Text style={[styles.description, styles.descriptionTwo]}>
          Por favor, entre em contato com a Alfa Soluções e Logísticas para
          recuperar seu acesso.
        </Text>

        <TouchableOpacity style={styles.primaryButton} onPress={handleVoltar}>
          <Text style={styles.primaryButtonText}>Voltar</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
