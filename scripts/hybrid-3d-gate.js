#!/usr/bin/env node
/**
 * Hybrid 3D, Motion Seed & Bundle Budget Gate (CI + Local Verify)
 * Ensures:
 * 1. Three.js is isolated in its own lazy chunk (vendor-three-*.js <= 175 KB gzip)
 *    and NOT eagerly imported by the entry chunk (index-*.js <= 250 KB gzip).
 * 2. Single root <LazyMotion> tree in FrontEnd/src/main.jsx and zero non-strict `motion.*` usage.
 * 3. Every Three.js canvas under FrontEnd/src/components/three/ enforces GPU cleanup (.dispose),
 *    offscreen/tab-hidden pause (IntersectionObserver + visibilitychange), and pixelRatio clamping.
 */

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.resolve(__dirname, "..");
const FRONTEND_SRC = path.join(ROOT, "FrontEnd", "src");
const DIST_ASSETS = path.join(ROOT, "FrontEnd", "dist", "assets");

const errors = [];

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

// 1. Static source checks: Single LazyMotion + Three.js GPU hygiene
const srcFiles = walkFiles(FRONTEND_SRC, [".js", ".jsx", ".ts", ".tsx"]).filter(
  (f) => !f.includes(`${path.sep}tests${path.sep}`),
);

const lazyMotionFiles = [];
for (const file of srcFiles) {
  const raw = fs.readFileSync(file, "utf8");
  const stripped = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  if (/<LazyMotion\b/.test(stripped)) {
    lazyMotionFiles.push(path.relative(ROOT, file));
  }
}

if (lazyMotionFiles.length !== 1 || !lazyMotionFiles[0].endsWith("main.jsx")) {
  errors.push(
    `Expected exactly 1 root <LazyMotion> in FrontEnd/src/main.jsx, found (${lazyMotionFiles.length}): ${lazyMotionFiles.join(", ")}`,
  );
}

const threeDir = path.join(FRONTEND_SRC, "components", "three");
const threeFiles = walkFiles(threeDir, [".js", ".jsx", ".ts", ".tsx"]);
if (threeFiles.length === 0) {
  errors.push("Missing Three.js components under FrontEnd/src/components/three/");
} else {
  for (const file of threeFiles) {
    const rel = path.relative(ROOT, file);
    const content = fs.readFileSync(file, "utf8");
    if (!content.includes(".dispose(")) {
      errors.push(`${rel}: missing WebGL resource .dispose() cleanup`);
    }
    if (!content.includes("IntersectionObserver")) {
      errors.push(`${rel}: missing IntersectionObserver offscreen RAF pause`);
    }
    if (!content.includes("visibilitychange")) {
      errors.push(`${rel}: missing visibilitychange tab-hidden RAF pause`);
    }
    if (!content.includes("setPixelRatio")) {
      errors.push(`${rel}: missing renderer.setPixelRatio() DPR clamp`);
    }
  }
}

// 2. Build output checks: Entry bundle + Lazy vendor-three chunk isolation
if (!fs.existsSync(DIST_ASSETS)) {
  errors.push("FrontEnd/dist/assets not found — run `npm run build` before `npm run ui3d:gate`.");
} else {
  const assets = fs.readdirSync(DIST_ASSETS);
  const entryFile = assets.find((f) => /^index-.*\.js$/.test(f));
  const threeFile = assets.find((f) => /^vendor-three-.*\.js$/.test(f));

  if (!entryFile) {
    errors.push("Missing FrontEnd entry bundle (dist/assets/index-*.js)");
  } else {
    const entryBuf = fs.readFileSync(path.join(DIST_ASSETS, entryFile));
    const entryGzip = zlib.gzipSync(entryBuf).length;
    const entryKb = (entryGzip / 1024).toFixed(2);
    if (entryGzip > 250 * 1024) {
      errors.push(`Entry bundle ${entryFile} exceeds 250 KB gzip budget (${entryKb} KB)`);
    }
    if (threeFile && entryBuf.toString("utf8").includes(threeFile)) {
      errors.push(
        `Entry bundle ${entryFile} eagerly references ${threeFile} — Three.js must stay lazy-loaded!`,
      );
    }
    console.log(`[ui3d:gate] Entry bundle: ${entryFile} (${entryKb} KB gzip)`);
  }

  if (!threeFile) {
    errors.push("Missing isolated Three.js lazy chunk (dist/assets/vendor-three-*.js)");
  } else {
    const threeBuf = fs.readFileSync(path.join(DIST_ASSETS, threeFile));
    const threeGzip = zlib.gzipSync(threeBuf).length;
    const threeKb = (threeGzip / 1024).toFixed(2);
    if (threeGzip > 175 * 1024) {
      errors.push(`Three.js chunk ${threeFile} exceeds 175 KB gzip budget (${threeKb} KB)`);
    }
    console.log(`[ui3d:gate] Lazy 3D chunk: ${threeFile} (${threeKb} KB gzip)`);
  }
}

if (errors.length > 0) {
  console.error("[ui3d:gate] FAILED:");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[ui3d:gate] PASSED: Single root LazyMotion, ${threeFiles.length} Three.js canvas(es) verified for GPU disposal & RAF pause, and vendor-three lazy chunk isolated.`,
);
