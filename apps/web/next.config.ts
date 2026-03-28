import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Web-only app (Capacitor removed from this project)
  output: "standalone",
  distDir: ".next-web",
  outputFileTracingRoot: path.join(__dirname, "../.."),

  trailingSlash: false,

  images: {
    unoptimized: true,
  },

  transpilePackages: ["@alfa/contracts", "@alfa/api-types"],

  // Desabilitar TypeScript errors
  typescript: {
    ignoreBuildErrors: true,
  },

  // Desabilitar ESLint errors
  eslint: {
    ignoreDuringBuilds: true,
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
    ];
  },

  // Variáveis de ambiente
  env: {
    NEXT_PUBLIC_API_URL:
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:8000",
    NEXT_PUBLIC_BACKEND_URL:
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "https://alfa-dashboard-alfa-backend.uaoswc.easypanel.host",
  },
};

export default nextConfig;
