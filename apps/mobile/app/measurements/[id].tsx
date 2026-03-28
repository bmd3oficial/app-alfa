import { useState, useEffect } from "react";
import {
  Text,
  View,
  TouchableOpacity,
  TextInput,
  Image,
  ScrollView,
  Keyboard,
  TouchableWithoutFeedback,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, ChevronDown, Plus, Save, X, Lock } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import Toast from "react-native-toast-message";

import styles from "./styles";
import { useAuthStore } from "@/src/store/authStore";
import { updateMeasurement } from "@/src/services/measurementService";

export default function EditMeasurementsScreen() {
  const { token } = useAuthStore();
  const { id, status } = useLocalSearchParams();
  const router = useRouter();

  const measurementId = Array.isArray(id) ? id[0] : id;
  const measurementStatus = Array.isArray(status) ? status[0] : status;
  const isReadOnly = measurementStatus === "Pendente";
  const [open, setOpen] = useState(false);
  const [measurementSelected, setMeasurementSelected] = useState<string | null>(
    null
  );
  const [images, setImages] = useState<(string | null)[]>([
    null,
    null,
    null,
    null,
    null,
    null,
  ]);
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  const [comment, setComment] = useState("");

  useEffect(() => {
    (async () => {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Toast.show({
          type: "error",
          text1: "Permissão negada",
          text2: "Precisamos de acesso à galeria para selecionar imagens",
        });
        setHasPermission(false);
      } else {
        setHasPermission(true);
      }
    })();
  }, []);

  const closeDropdown = () => {
    if (open) setOpen(false);
    Keyboard.dismiss();
  };

  const pickImage = async (index: number) => {
    if (!hasPermission) {
      Toast.show({
        type: "error",
        text1: "Permissão necessária",
        text2: "Habilite o acesso à galeria nas configurações",
      });
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.7,
      });

      if (!result.canceled) {
        const asset = result.assets[0];

        if (!asset.uri.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
          Toast.show({
            type: "error",
            text1: "Arquivo inválido",
            text2: "Apenas imagens (jpg, jpeg, png, gif, webp) são permitidas",
          });
          return;
        }

        const newImages = [...images];
        newImages[index] = asset.uri;
        setImages(newImages);

        Toast.show({
          type: "success",
          text1: "Imagem adicionada!",
          text2: `Imagem adicionada no slot ${index + 1}`,
        });
      }
    } catch (error) {
      console.log(error);
      Toast.show({
        type: "error",
        text1: "Erro ao adicionar imagem",
        text2: "Tente novamente.",
      });
    }
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages[index] = null;
    setImages(newImages);

    Toast.show({
      type: "info",
      text1: "Imagem removida",
      text2: `Slot ${index + 1} está vazio`,
    });
  };

  const handleSubmit = async () => {
    try {
      if (!token) {
        Toast.show({
          type: "error",
          text1: "Token inválido",
          text2: "Faça login novamente",
        });
        return;
      }

      if (!measurementSelected) {
        Toast.show({
          type: "error",
          text1: "Selecione o tipo de medição",
          text2: "Esse campo é obrigatório",
        });
        return;
      }

      const updated = await updateMeasurement(
        measurementId,
        measurementSelected,
        comment || null,
        images
      );

      Toast.show({
        type: "success",
        text1: "Medição atualizada!",
        text2: "Dados e anexos enviados com sucesso.",
      });

      router.push("/home");
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Erro ao atualizar medição",
        text2: "Tente novamente",
      });
    }
  };

  return (
    <TouchableWithoutFeedback onPress={closeDropdown} accessible={false}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.push("/home")}
          >
            <ChevronLeft color="#FEFEFE" size={24} />
          </TouchableOpacity>

          <Image
            source={require("../../assets/images/alfa-logo-reduzida.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="always"
          showsVerticalScrollIndicator={false}
          bounces={false}
          automaticallyAdjustKeyboardInsets={true}
          keyboardDismissMode="interactive"
        >
          <View style={styles.contentWrapper}>
            <Text style={styles.title}>{isReadOnly ? "Medição enviada" : "Nova medição"}</Text>

            {isReadOnly && (
              <View style={{
                backgroundColor: "#eab308",
                paddingVertical: 8,
                paddingHorizontal: 16,
                borderRadius: 8,
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 16,
              }}>
                <Lock color="#000" size={16} style={{ marginRight: 8 }} />
                <Text style={{ color: "#000", fontWeight: "600", fontSize: 14 }}>
                  Aguardando aprovação - Somente leitura
                </Text>
              </View>
            )}

            <View style={styles.formContainer}>
              <View style={styles.dropdownWrapper}>
                <TouchableOpacity
                  style={[styles.dropdownContainer, isReadOnly && { opacity: 0.6 }]}
                  onPress={() => !isReadOnly && setOpen(!open)}
                  activeOpacity={isReadOnly ? 1 : 0.8}
                  disabled={isReadOnly}
                >
                  <Text
                    style={[
                      styles.dropdownPlaceholder,
                      measurementSelected && { color: "#000" },
                    ]}
                  >
                    {measurementSelected
                      ? measurementSelected
                      : "Selecione o tipo de medição"}
                  </Text>
                  <ChevronDown color="#666" size={20} />
                </TouchableOpacity>

                {open && !isReadOnly && (
                  <View style={styles.dropdownList}>
                    {["Rolante", "Basculante"].map((item, index, arr) => (
                      <TouchableOpacity
                        key={item}
                        style={[
                          styles.dropdownItem,
                          index === arr.length - 1 && styles.dropdownItemLast,
                        ]}
                        onPress={() => {
                          setMeasurementSelected(item);
                          setOpen(false);
                        }}
                      >
                        <Text>{item}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              <View style={styles.space} />

              <Text style={styles.sectionLabel}>
                Anexar imagens {!isReadOnly && <Text style={{ color: "#FD0544" }}>*</Text>}
              </Text>

              <View style={[styles.imageUploadContainer, isReadOnly && { opacity: 0.6 }]}>
                {images.map((img, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.imageUploadButton,
                      img && { borderColor: "#FEFEFE" },
                    ]}
                    onPress={() =>
                      !isReadOnly && (img ? removeImage(index) : pickImage(index))
                    }
                    disabled={isReadOnly}
                    activeOpacity={isReadOnly ? 1 : 0.7}
                  >
                    {img ? (
                      <>
                        <Image source={{ uri: img }} style={styles.imageSlot} />
                        {!isReadOnly && (
                          <View style={styles.removeIconWrapper}>
                            <X color="#FEFEFE" size={16} />
                          </View>
                        )}
                      </>
                    ) : (
                      <Plus color="#FEFEFE" size={30} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.sectionLabelContainer}>
                <Text style={styles.sectionLabelTwo}>Comentário</Text>
                <Text style={styles.charCount}>{comment.length} / 255</Text>
              </View>

              <TextInput
                style={[styles.commentInput, isReadOnly && { opacity: 0.6 }]}
                placeholder="Assunto..."
                placeholderTextColor="#999"
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                keyboardAppearance="dark"
                value={comment}
                onChangeText={setComment}
                maxLength={255}
                editable={!isReadOnly}
              />

              <View style={styles.buttonContainer}>
                {!isReadOnly ? (
                  <>
                    <TouchableOpacity
                      style={styles.submitButton}
                      onPress={handleSubmit}
                    >
                      <Save color="#FEFEFE" size={16} style={styles.buttonIcon} />
                      <Text style={styles.submitButtonText}>Enviar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => router.push("/home")}
                    >
                      <Text style={styles.cancelButtonText}>Cancelar</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity
                    style={[styles.cancelButton, { flex: 1 }]}
                    onPress={() => router.push("/home")}
                  >
                    <Text style={styles.cancelButtonText}>Voltar</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <View style={styles.bottomSpacer} />
          </View>
        </ScrollView>
      </View>
    </TouchableWithoutFeedback>
  );
}
