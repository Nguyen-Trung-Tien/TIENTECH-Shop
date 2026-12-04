/* global process */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const localesDir = path.resolve(__dirname, "../src/locales");
const viDir = path.join(localesDir, "vi");
const enDir = path.join(localesDir, "en");

function flattenKeys(obj, prefix = "") {
  const keys = [];
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    return keys;
  }
  for (const key of Object.keys(obj)) {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    const value = obj[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...flattenKeys(value, nextKey));
    } else {
      keys.push(nextKey);
    }
  }
  return keys;
}

function readJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort();
}

const viFiles = readJsonFiles(viDir);
const enFiles = readJsonFiles(enDir);

let hasError = false;

const missingInEnFiles = viFiles.filter((f) => !enFiles.includes(f));
const extraInEnFiles = enFiles.filter((f) => !viFiles.includes(f));

if (missingInEnFiles.length > 0) {
  console.error(`[i18n:check] Missing files in en/: ${missingInEnFiles.join(", ")}`);
  hasError = true;
}
if (extraInEnFiles.length > 0) {
  console.error(`[i18n:check] Extra files in en/: ${extraInEnFiles.join(", ")}`);
  hasError = true;
}

const sharedFiles = viFiles.filter((f) => enFiles.includes(f));

for (const file of sharedFiles) {
  const viJson = JSON.parse(fs.readFileSync(path.join(viDir, file), "utf8"));
  const enJson = JSON.parse(fs.readFileSync(path.join(enDir, file), "utf8"));

  const viKeys = new Set(flattenKeys(viJson));
  const enKeys = new Set(flattenKeys(enJson));

  const missingInEn = [...viKeys].filter((k) => !enKeys.has(k));
  const missingInVi = [...enKeys].filter((k) => !viKeys.has(k));

  if (missingInEn.length > 0) {
    console.error(`[i18n:check] ${file} missing in en/: ${missingInEn.join(", ")}`);
    hasError = true;
  }
  if (missingInVi.length > 0) {
    console.error(`[i18n:check] ${file} missing in vi/: ${missingInVi.join(", ")}`);
    hasError = true;
  }
}

if (hasError) {
  console.error("[i18n:check] FAILED: Locale keys are out of sync.");
  process.exit(1);
}

console.log(`[i18n:check] PASSED: ${sharedFiles.length} namespaces in sync between vi/ and en/.`);
