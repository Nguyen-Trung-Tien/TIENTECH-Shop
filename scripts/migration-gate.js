#!/usr/bin/env node
/**
 * Append-Only Migration Gate
 * Blocks modifications, deletions, or renames of existing files in BackEnd/src/migrations/.
 * Only newly added migration files (status 'A') are permitted.
 */
const { execFileSync } = require("node:child_process");
const path = require("node:path");

const MIGRATIONS_PATH = "BackEnd/src/migrations";

function runGitDiff(args) {
  try {
    const out = execFileSync("git", args, {
      cwd: path.resolve(__dirname, ".."),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return out
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch (err) {
    // If git diff range is invalid (e.g. shallow clone or initial commit), return empty
    if (err && err.status === 128) {
      return [];
    }
    throw err;
  }
}

function parseArgs() {
  const args = process.argv.slice(2);
  const rangeIdx = args.indexOf("--range");
  if (rangeIdx !== -1 && args[rangeIdx + 1]) {
    return { range: args[rangeIdx + 1] };
  }
  return { range: null };
}

function main() {
  const { range } = parseArgs();
  const lines = range
    ? runGitDiff(["diff", "--name-status", range, "--", MIGRATIONS_PATH])
    : runGitDiff(["diff", "--name-status", "HEAD", "--", MIGRATIONS_PATH]);

  const violations = [];
  const added = [];

  for (const line of lines) {
    const parts = line.split(/\t+/);
    const status = parts[0] || "";
    const filePath = parts.slice(1).join(" -> ");

    if (status.startsWith("A")) {
      added.push(filePath);
    } else if (
      status.startsWith("M") ||
      status.startsWith("D") ||
      status.startsWith("R") ||
      status.startsWith("C") ||
      status.startsWith("T")
    ) {
      violations.push({ status, filePath });
    }
  }

  if (violations.length > 0) {
    console.error(
      "\x1b[31m%s\x1b[0m",
      "❌ [migration-gate] FAILED: Existing migration files must NOT be modified, deleted, or renamed (Append-Only Policy)!",
    );
    for (const v of violations) {
      console.error(`   [${v.status}] ${v.filePath}`);
    }
    console.error(
      "   Create a new timestamped migration file instead (`BackEnd/src/migrations/<timestamp>-<name>.js`).",
    );
    process.exit(1);
  }

  console.log(
    `[migration-gate] PASSED: 0 existing migrations modified/deleted (${added.length} new append-only migration(s) detected).`,
  );
}

main();
