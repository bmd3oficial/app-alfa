import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import Toast from "react-native-toast-message";

import styles from "./login.styles";
import { useAuthStore } from "@/src/store/authStore";
import { logger } from "@/src/utils/logger";

export default function LoginScreen() {
  const { login, loading } = useAuthStore();
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Toast.show({
        type: "warning",
        text1: "Atenção",
        text2: "Preencha email e senha para continuar",
      });
      return;
    }

    try {
      logger.log("=== INICIANDO LOGIN NA TELA ===");
      logger.log("Email digitado:", email);

      await login(email, password);

      logger.log("Login bem-sucedido, redirecionando...");

      Toast.show({
        type: "success",
        text1: "Sucesso!",
        text2: "Login realizado com sucesso",
      });

      router.replace("/home");
    } catch (error: any) {
      logger.error("=== ERRO NA TELA DE LOGIN ===");
      logger.error("Error completo:", error);
      logger.error("Error message:", error?.message);
      logger.error("Error stack:", error?.stack);

      Toast.show({
        type: "error",
        text1: "Erro",
        text2: error.message || "Não foi possível realizar o login",
      });
    }
  };

  const handleForgotPassword = () => {
    router.push("/auth/forgot-password");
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
        <View style={styles.logoContainer}>
          <Image
            source={require("../../assets/images/alfa-logo.png")}
            style={styles.logo}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="exemplo@gmail.com"
            placeholderTextColor="#888"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Senha</Text>
          <TextInput
            style={styles.input}
            placeholder="sua senha"
            placeholderTextColor="#888"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.loginButton, loading && { opacity: 0.7 }]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FEFEFE" />
            ) : (
              <Text style={styles.loginButtonText}>Entrar</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.forgotPasswordButton}
            onPress={handleForgotPassword}
          >
            <Text style={styles.forgotPasswordText}>Esqueci a senha</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
