import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  ...(process.env.DEV_ORIGIN
    ? { allowedDevOrigins: [process.env.DEV_ORIGIN] }
    : {}),
  serverExternalPackages: ["playwright-core"],
  turbopack: {
    root: projectRoot,
  },
};

export default nextConfig;
