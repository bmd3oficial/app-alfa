import React from "react";
import { View, Text, StyleSheet, Dimensions } from "react-native";
import { ToastConfig } from "react-native-toast-message";
import { CheckCircle, XCircle, AlertTriangle, Info } from "lucide-react-native";

const screenWidth = Dimensions.get("window").width;

const SuccessToast = (props: any) => (
  <View style={styles.toastContainer}>
    <CheckCircle style={styles.icon} color="#28a745" size={24} />
    <View style={styles.textContainer}>
      <Text style={styles.titleText} numberOfLines={2} ellipsizeMode="tail">
        {props.text1}
      </Text>
      {props.text2 && (
        <Text style={styles.messageText} numberOfLines={3} ellipsizeMode="tail">
          {props.text2}
        </Text>
      )}
    </View>
  </View>
);

const ErrorCustomToast = (props: any) => (
  <View style={styles.toastContainer}>
    <XCircle style={styles.icon} color="#dc3545" size={24} />
    <View style={styles.textContainer}>
      <Text style={styles.titleText} numberOfLines={2} ellipsizeMode="tail">
        {props.text1}
      </Text>
      {props.text2 && (
        <Text style={styles.messageText} numberOfLines={3} ellipsizeMode="tail">
          {props.text2}
        </Text>
      )}
    </View>
  </View>
);

const WarningToast = (props: any) => (
  <View style={styles.toastContainer}>
    <AlertTriangle style={styles.icon} color="#ffc107" size={24} />
    <View style={styles.textContainer}>
      <Text style={styles.titleText} numberOfLines={2} ellipsizeMode="tail">
        {props.text1}
      </Text>
      {props.text2 && (
        <Text style={styles.messageText} numberOfLines={3} ellipsizeMode="tail">
          {props.text2}
        </Text>
      )}
    </View>
  </View>
);

const InfoToast = (props: any) => (
  <View style={styles.toastContainer}>
    <Info style={styles.icon} color="#17a2b8" size={24} />
    <View style={styles.textContainer}>
      <Text style={styles.titleText} numberOfLines={2} ellipsizeMode="tail">
        {props.text1}
      </Text>
      {props.text2 && (
        <Text style={styles.messageText} numberOfLines={3} ellipsizeMode="tail">
          {props.text2}
        </Text>
      )}
    </View>
  </View>
);

export const toastConfig: ToastConfig = {
  success: SuccessToast,
  error: ErrorCustomToast,
  warning: WarningToast,
  info: InfoToast,
};

const styles = StyleSheet.create({
  toastContainer: {
    minHeight: 50,
    maxWidth: screenWidth - 40,
    backgroundColor: "#FEFEFE",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  icon: {
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
    flexShrink: 1,
  },
  titleText: {
    fontFamily: "Poppins-Bold",
    fontSize: 16,
    color: "#333",
  },
  messageText: {
    fontFamily: "Poppins-Regular",
    fontSize: 14,
    color: "#666",
    flexWrap: "wrap",
  },
});
