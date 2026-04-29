import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Turbopack alias for react-pdf (canvas is optional in browser builds)
  turbopack: {
    resolveAlias: {
      canvas: "./src/lib/canvas-mock.ts",
    },
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000",
  },
};

export default nextConfig;
