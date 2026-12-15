import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit .next/standalone: a minimal server with only the files it needs,
  // used by the Dockerfile.
  output: "standalone",
  // Pin the workspace root so a stray lockfile in a parent folder isn't picked up.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
