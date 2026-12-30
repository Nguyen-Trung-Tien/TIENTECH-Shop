#!/usr/bin/env node
/**
 * Zero-dependency Secret Scanning Gate for TIENTECH-Shop.
 * Usage:
 *   node scripts/secret-scan-gate.js           # Scan all tracked files (npm run verify)
 *   node scripts/secret-scan-gate.js --staged  # Scan only git staged files (.husky/pre-commit)
 *
 * Security rule: NEVER print matched secret values to stdout/stderr.
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const isStagedOnly = process.argv.includes("--staged");
const rootDir = path.resolve(__dirname, "..");

const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".ico",
  ".svg",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".pdf",
  ".zip",
  ".gz",
  ".tar",
  ".mp4",
  ".mp3",
  ".wav",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
]);

const SKIP_CONTENT_FILES = new Set([
  "package-lock.json",
  "scripts/secret-scan-gate.js",
]);

const FORBIDDEN_FILE_PATTERNS = [
  {
    name: "FORBIDDEN_ENV_FILE",
    test: (relPath) => {
      const base = path.basename(relPath).toLowerCase();
      if (base.endsWith(".example") || base.endsWith(".sample") || base.endsWith(".template")) {
        return false;
      }
      return base === ".env" || base.startsWith(".env.") || base.endsWith(".env");
    },
  },
  {
    name: "FORBIDDEN_KEY_OR_CERT_FILE",
    test: (relPath) => /\.(key|pem|p12|pfx)$/i.test(relPath),
  },
  {
    name: "FORBIDDEN_SECRETS_FILE",
    test: (relPath) => {
      const normalized = relPath.replace(/\\/g, "/").toLowerCase();
      if (normalized.endsWith(".example.yaml") || normalized.endsWith(".example.yml") || normalized.endsWith(".example.json")) {
        return false;
      }
      const base = path.basename(normalized);
      return (
        base === "secrets.json" ||
        base.includes("serviceaccount") && base.endsWith(".json") ||
        (normalized.startsWith("deploy/") && base.includes("secrets") && (base.endsWith(".yaml") || base.endsWith(".yml")))
      );
    },
  },
];

const PLACEHOLDER_TOKENS = [
  "change_me",
  "your_",
  "dummy",
  "example",
  "placeholder",
  "replace_me",
  "xxxx",
  "test_",
  "mock_",
  "fake_",
  "sample_",
];

const isPlaceholderValue = (val) => {
  const lower = String(val || "").trim().toLowerCase();
  if (!lower || lower.length < 6) return true;
  if (lower.startsWith("${") || lower.startsWith("process.env") || lower.startsWith("<")) {
    return true;
  }
  return PLACEHOLDER_TOKENS.some((tok) => lower.includes(tok));
};

const SECRET_RULES = [
  {
    name: "GOOGLE_API_KEY",
    regex: /\bAIza[0-9A-Za-z\-_]{35}\b/,
  },
  {
    name: "OPENAI_OR_STRIPE_SECRET_KEY",
    regex: /\b(sk-(?:proj-|live-|test-)?[A-Za-z0-9\-_]{24,})\b/,
  },
  {
    name: "SENDGRID_API_KEY",
    regex: /\bSG\.[A-Za-z0-9\-_]{16,}\.[A-Za-z0-9\-_]{16,}\b/,
  },
  {
    name: "BREVO_SMTP_OR_API_KEY",
    regex: /\bx(?:key|smtp)sib-[A-Za-z0-9\-]{20,}\b/,
  },
  {
    name: "RESEND_API_KEY",
    regex: /\bre_[A-Za-z0-9_]{24,}\b/,
  },
  {
    name: "GITHUB_TOKEN",
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{30,}\b/,
  },
  {
    name: "AWS_ACCESS_KEY_ID",
    regex: /\bAKIA[0-9A-Z]{16}\b/,
  },
  {
    name: "PRIVATE_KEY_BLOCK",
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/,
  },
  {
    name: "CLOUDINARY_CREDENTIALS_URI",
    regex: /cloudinary:\/\/[0-9A-Za-z_.-]+:[0-9A-Za-z_.-]{8,}@[0-9A-Za-z_.-]+/i,
  },
  {
    name: "HARDCODED_SENSITIVE_ENV_ASSIGNMENT",
    skipInTests: true,
    regex:
      /\b(EMAIL_PASS|SMTP_PASS|SMTP_PASSWORD|JWT_ACCESS_SECRET|JWT_REFRESH_SECRET|VNP_HASH_SECRET|PAYPAL_CLIENT_SECRET|GOOGLE_CLIENT_SECRET|CLOUDINARY_API_SECRET|GEMINI_API_KEY|OPENAI_API_KEY|TWO_FACTOR_ENCRYPTION_KEY)\s*(?:=\s*["']?([^"'\s#;,()]{10,})["']?|:\s*["']([^"'\s]{10,})["'])/,
    validateMatch: (match) => !isPlaceholderValue(match[2] || match[3]),
  },
];

function getTargetFiles() {
  const cmd = isStagedOnly
    ? "git diff --cached --name-only --diff-filter=ACMR"
    : "git ls-files";
  const output = execSync(cmd, { cwd: rootDir, encoding: "utf8" });
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function isTestOrDocFile(relPath) {
  const normalized = relPath.replace(/\\/g, "/");
  return (
    normalized.includes("/tests/") ||
    normalized.includes("/__tests__/") ||
    normalized.endsWith(".test.js") ||
    normalized.endsWith(".spec.js") ||
    normalized.endsWith(".md") ||
    normalized.endsWith(".env.example") ||
    normalized.endsWith(".example.yaml")
  );
}

function run() {
  const files = getTargetFiles();
  const findings = [];

  for (const relPath of files) {
    const normalized = relPath.replace(/\\/g, "/");

    for (const rule of FORBIDDEN_FILE_PATTERNS) {
      if (rule.test(normalized)) {
        findings.push({
          file: normalized,
          line: 1,
          rule: rule.name,
        });
      }
    }

    if (SKIP_CONTENT_FILES.has(normalized)) continue;
    const ext = path.extname(normalized).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) continue;

    const absPath = path.join(rootDir, relPath);
    if (!fs.existsSync(absPath)) continue;

    let stat;
    try {
      stat = fs.statSync(absPath);
    } catch {
      continue;
    }
    if (!stat.isFile() || stat.size > 1024 * 1024) continue;

    const content = fs.readFileSync(absPath, "utf8");
    const lines = content.split(/\r?\n/);
    const inTestOrDoc = isTestOrDocFile(normalized);

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      for (const rule of SECRET_RULES) {
        if (rule.skipInTests && inTestOrDoc) continue;
        const match = rule.regex.exec(line);
        if (!match) continue;
        if (rule.validateMatch && !rule.validateMatch(match)) continue;
        findings.push({
          file: normalized,
          line: i + 1,
          rule: rule.name,
        });
      }
    }
  }

  if (findings.length > 0) {
    console.error(
      `[secret:gate] FAILED: Detected ${findings.length} potential secret/key violation(s) (values redacted):`,
    );
    for (const f of findings) {
      console.error(`  - ${f.file}:${f.line} [${f.rule}]`);
    }
    process.exit(1);
  }

  console.log(
    `[secret:gate] PASSED: Scanned ${files.length} ${isStagedOnly ? "staged" : "tracked"} file(s) with 0 secret violations.`,
  );
}

run();
