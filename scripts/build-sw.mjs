/**
 * Builds public/sw.js from src/sw/sw.ts. Runs after `next build`, because the service worker
 * holds the list of every file that build made.
 */
import { injectManifest } from "@serwist/build";
import { build } from "esbuild";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const buildId = (await readFile(".next/BUILD_ID", "utf8")).trim();
const temp = await mkdtemp(path.join(tmpdir(), "hisabnex-sw-"));

try {
  const bundled = path.join(temp, "sw.js");
  await build({
    entryPoints: ["src/sw/sw.ts"],
    outfile: bundled,
    bundle: true,
    minify: true,
    format: "iife",
    target: "es2020",
    define: { "process.env.NODE_ENV": '"production"' },
  });

  const { count, size, warnings } = await injectManifest({
    swSrc: bundled,
    swDest: "public/sw.js",
    globDirectory: ".next/static",
    globPatterns: ["**/*.{js,css,woff2}"],
    modifyURLPrefix: { "": "/_next/static/" },
    // The names already change with the content.
    dontCacheBustURLsMatching: /./,
    additionalPrecacheEntries: [
      { url: "/offline", revision: buildId },
      { url: "/offline.html", revision: buildId },
    ],
  });
  if (warnings.length > 0) throw new Error(warnings.join("\n"));
  console.log(`Service worker: ${count} files, ${(size / 1024 / 1024).toFixed(1)} MB`);
} finally {
  await rm(temp, { recursive: true });
}
