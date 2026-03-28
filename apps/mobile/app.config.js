import "dotenv/config";

export default ({ config }) => {
  return {
    ...config,
    extra: {
      API_URL: process.env.API_URL,
      router: {},
      eas: {
        projectId: "18d92534-ab9e-40ac-80f4-89fd72e858d1",
      },
    },
  };
};
