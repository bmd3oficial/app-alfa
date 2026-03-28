import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#1B222B",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  logoContainer: {
    marginBottom: 40,
    alignItems: "center",
  },
  logo: {
    width: 150,
    height: 150,
    resizeMode: "contain",
  },
  inputGroup: {
    width: "100%",
    marginBottom: 10,
  },
  label: {
    fontFamily: "Poppins-Medium",
    color: "#FEFEFE",
    fontSize: 16,
    marginBottom: 8,
  },
  input: {
    fontFamily: "Poppins-Regular",
    width: "100%",
    height: 55,
    backgroundColor: "#3A3A3A",
    paddingHorizontal: 15,
    color: "#FEFEFE",
    fontSize: 16,
    borderWidth: 2,
    borderColor: "#FEFEFE",
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 10,
  },
  loginButton: {
    backgroundColor: "#FD0544",
    paddingVertical: 5,
    paddingHorizontal: 10,
    flex: 1,
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  loginButtonText: {
    fontFamily: "Poppins-Bold",
    color: "#FEFEFE",
    fontSize: 18,
  },
  forgotPasswordButton: {
    paddingVertical: 15,
    paddingHorizontal: 10,
    flex: 1,
    marginLeft: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  forgotPasswordText: {
    fontFamily: "Poppins-SemiBold",
    color: "#FEFEFE",
    fontSize: 18,
  },
});

export default styles;
