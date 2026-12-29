import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const isStaticExport =
  process.env.STATIC_EXPORT === "true" || Boolean(basePath);

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? { output: "export" }
    : { cacheComponents: true, partialPrefetching: true }),
  trailingSlash: true,
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
  images: {
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
