import type { NextConfig } from "next";

const cmsUrl = new URL(process.env.NEXT_PUBLIC_CMS_URL || "http://localhost:1337");
// Cloud media bucket / CDN (the CMS's S3_PUBLIC_URL), e.g. https://media.aljute.sa. Optional.
const mediaUrl = process.env.NEXT_PUBLIC_MEDIA_URL ? new URL(process.env.NEXT_PUBLIC_MEDIA_URL) : null;
const proto = (u: URL) => u.protocol.replace(":", "") as "http" | "https";

const nextConfig: NextConfig = {
  // Self-contained server bundle (node .next/standalone/server.js), used by the Docker image too
  output: "standalone",
  poweredByHeader: false,
  images: {
    // Local dev serves media from localhost, which the optimizer refuses; production uses the public CMS host.
    unoptimized: process.env.IMAGES_UNOPTIMIZED === "true",
    remotePatterns: [
      { protocol: proto(cmsUrl), hostname: cmsUrl.hostname, port: cmsUrl.port, pathname: "/uploads/**" },
      ...(mediaUrl
        ? [{ protocol: proto(mediaUrl), hostname: mediaUrl.hostname, port: mediaUrl.port, pathname: `${mediaUrl.pathname.replace(/\/$/, "")}/**` }]
        : []),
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
