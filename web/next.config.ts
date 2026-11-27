import type { NextConfig } from "next";

const cmsUrl = new URL(process.env.NEXT_PUBLIC_CMS_URL || "http://localhost:1337");

const nextConfig: NextConfig = {
  // Self-contained server bundle for Hostinger (node .next/standalone/server.js)
  output: "standalone",
  poweredByHeader: false,
  images: {
    // Local dev serves media from localhost, which the optimizer refuses; production uses the public CMS host.
    unoptimized: process.env.IMAGES_UNOPTIMIZED === "true",
    remotePatterns: [
      {
        protocol: cmsUrl.protocol.replace(":", "") as "http" | "https",
        hostname: cmsUrl.hostname,
        port: cmsUrl.port,
        pathname: "/uploads/**",
      },
    ],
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
