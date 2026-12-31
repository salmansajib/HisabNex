import { execFileSync } from "node:child_process";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // While offline, navigations and saves wait and are sent again on reconnect. A save can
    // reach the server twice this way, so new entries carry their own id (see saveEntry).
    useOffline: true,
  },
  compiler: {
    // Here and not after `next build`: Vercel copies public/ before that ends.
    runAfterProductionCompile: async ({ projectDir }) => {
      execFileSync(process.execPath, ["scripts/build-sw.mjs"], { cwd: projectDir, stdio: "inherit" });
    },
  },
  async headers() {
    return [
      // Always check for a new service worker, so a fix reaches installed apps.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
    ];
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
