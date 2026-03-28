import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1B222B",
  },
  header: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: "#1B222B",
    position: "relative",
  },
  logo: {
    height: 45,
    width: 100,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  greeting: {
    fontFamily: "Poppins-Bold",
    fontSize: 22,
    color: "#FEFEFE",
    marginBottom: 30,
  },
  sectionTitle: {
    fontFamily: "Poppins-SemiBold",
    fontSize: 18,
    color: "#FEFEFE",
    marginBottom: 15,
  },
  tableContainer: {
    backgroundColor: "#FEFEFE",
    borderRadius: 12,
    overflow: "hidden",
    flex: 1,
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#F5F5F5",
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  tableHeaderText: {
    fontFamily: "Poppins-SemiBold",
    flex: 1,
    fontSize: 14,
    color: "#333",
    textAlign: "left",
  },
  tableBody: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    minHeight: "100%",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  tableCell: {
    fontFamily: "Poppins-Regular",
    flex: 1,
    fontSize: 14,
    color: "#333",
    textAlign: "left",
  },
  emptyRow: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontFamily: "Poppins-Italic",
    fontSize: 16,
    color: "#848c99ff",
  },
  bottomNavigation: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1B222B",
    paddingVertical: 15,
    paddingBottom: 60,
  },
  navCard: {
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    borderRadius: 25,
    flexDirection: "row",
    padding: 5,
  },
  navButton: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
  },
  activeNavButton: {
    opacity: 1,
  },
  inactiveNavButton: {
    opacity: 0.5,
  },
});

export default styles;
