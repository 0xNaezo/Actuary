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
  // Demo video link for the hackathon form: the file lives in the GitHub release, not in git.
  async redirects() {
    return [{
      source: "/demo.mp4",
      destination: "https://github.com/0xNaezo/Actuary/releases/download/demo/actuary-demo.mp4",
      permanent: false,
    }];
  },
};

export default nextConfig;
