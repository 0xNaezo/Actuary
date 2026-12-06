import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Bundles and receipts are read from disk at build/runtime; make sure they ship with the server output.
  outputFileTracingIncludes: {
    "/**": ["./public/data/**/*", "./fixtures/data/**/*", "../docs/**/*"],
  },
  outputFileTracingRoot: path.join(process.cwd(), ".."),
  images: { remotePatterns: [{ protocol: "https", hostname: "s2.coinmarketcap.com" }] },
};

export default nextConfig;
