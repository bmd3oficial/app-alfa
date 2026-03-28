import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#1B222B",
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 40,
    paddingTop: 30,
    position: "relative",
  },
  backButton: {
    padding: 10,
    position: "absolute",
    top: 30,
    left: 0,
  },
  headerLogo: {
    width: 100,
    height: 45,
    resizeMode: "contain",
  },
  title: {
    fontFamily: "Poppins-Bold",
    fontSize: 24,
    color: "#FEFEFE",
    marginBottom: 10,
    marginTop: 20,
  },
  description: {
    fontFamily: "Poppins-Regular",
    fontSize: 16,
    color: "#D0D0D0",
    lineHeight: 22,
  },
  descriptionTwo: {
    marginTop: 8,
    marginBottom: 30,
  },
  primaryButton: {
    backgroundColor: "#FD0544",
    paddingVertical: 15,
    paddingHorizontal: 30,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  primaryButtonText: {
    fontFamily: "Poppins-Bold",
    color: "#FEFEFE",
    fontSize: 18,
  },
});

export default styles;
