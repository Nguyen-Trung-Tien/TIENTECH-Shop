const dotenv = require("dotenv");
const { z } = require("zod");

dotenv.config({ quiet: true });

const WEAK_SECRETS = new Set([
  "change_me",
  "change_me_min_32_chars",
  "123456",
  "12345678",
  "password",
  "secret",
  "jwt_secret",
  "dummy_key",
  "dummy_google_client_id",
  "dummy_google_client_secret",
  "dev_local_access_secret_do_not_use_in_prod",
  "dev_local_refresh_secret_do_not_use_in_prod",
  "root",
  "admin",
]);

const isWeakValue = (val) => {
  if (!val || typeof val !== "string") return true;
  const normalized = val.trim().toLowerCase();
  if (!normalized) return true;
  if (WEAK_SECRETS.has(normalized)) return true;
  if (normalized.startsWith("change_me")) return true;
  return false;
};

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production", "staging"])
      .default("development"),
    PORT: z.coerce.number().int().positive().default(8080),
    LOG_LEVEL: z.string().optional(),
    FRONTEND_URL: z.string().optional(),
    URL_REACT: z.string().optional(),
    CORS_ORIGINS: z.string().optional(),
    DATABASE_URL: z.string().optional(),
    DB_DIALECT: z.string().default("mysql"),
    DB_HOST: z.string().optional(),
    DB_PORT: z.coerce.number().int().positive().default(3306),
    DB_DATABASE_NAME: z.string().optional(),
    DB_USERNAME: z.string().optional(),
    DB_PASSWORD: z.string().optional(),
    DB_POOL_MIN: z.coerce.number().int().min(0).default(0),
    DB_POOL_MAX: z.coerce.number().int().positive().default(10),
    DB_SSL: z.string().optional(),
    DB_SSL_CA: z.string().optional(),
    DB_SSL_REJECT_UNAUTHORIZED: z.string().optional(),
    REDIS_URL: z.string().optional(),
    REDIS_REQUIRED: z.string().optional(),
    REQUIRE_REDIS_LOCKS: z.string().optional(),
    JWT_SECRET: z.string().optional(),
    JWT_ACCESS_SECRET: z.string().optional(),
    JWT_REFRESH_SECRET: z.string().optional(),
    JWT_ACCESS_EXPIRES: z.string().default("15m"),
    JWT_REFRESH_EXPIRES: z.string().default("7d"),
    JWT_ISSUER: z.string().default("tientech-shop-api"),
    JWT_AUDIENCE: z.string().default("tientech-shop-client"),
    TWO_FACTOR_ENCRYPTION_KEY: z.string().optional(),
    GEMINI_API_KEY: z.string().optional(),
    OPENAI_API_KEY: z.string().optional(),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    GOOGLE_CALLBACK_URL: z.string().optional(),
    EMAIL_USER: z.string().optional(),
    EMAIL_PASS: z.string().optional(),
    EMAIL_DAILY_LIMIT: z.coerce.number().int().positive().default(400),
    EMAIL_COOLDOWN_SECONDS: z.coerce.number().int().positive().default(60),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
    VNP_TMN_CODE: z.string().optional(),
    VNP_HASH_SECRET: z.string().optional(),
    VNP_URL: z.string().optional(),
    VNP_RETURN_URL: z.string().optional(),
    VNP_API: z.string().optional(),
    PAYPAL_MODE: z.enum(["sandbox", "live"]).default("sandbox"),
    PAYPAL_CLIENT_ID: z.string().optional(),
    PAYPAL_CLIENT_SECRET: z.string().optional(),
    PAYPAL_API_BASE: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const isStrictEnv =
      data.NODE_ENV === "production" || data.NODE_ENV === "staging";
    const isTestEnv = data.NODE_ENV === "test";

    if (isTestEnv) {
      return;
    }

    const hasDatabaseUrl = Boolean(data.DATABASE_URL && data.DATABASE_URL.trim());
    const hasDiscreteDb = Boolean(
      data.DB_HOST?.trim() &&
        data.DB_USERNAME?.trim() &&
        data.DB_DATABASE_NAME?.trim(),
    );

    if (!hasDatabaseUrl && !hasDiscreteDb) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DATABASE_URL"],
        message:
          "Database configuration missing: provide DATABASE_URL or DB_HOST, DB_USERNAME, and DB_DATABASE_NAME",
      });
    }

    const accessSecret = (
      data.JWT_ACCESS_SECRET ||
      data.JWT_SECRET ||
      ""
    ).trim();
    const refreshSecret = (
      data.JWT_REFRESH_SECRET ||
      data.JWT_SECRET ||
      ""
    ).trim();

    if (!accessSecret) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["JWT_SECRET"],
        message: "JWT_ACCESS_SECRET or JWT_SECRET is required",
      });
    }

    if (isStrictEnv) {
      if (!refreshSecret) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["JWT_REFRESH_SECRET"],
          message:
            "JWT_REFRESH_SECRET (or JWT_SECRET) is required in production/staging",
        });
      }

      if (accessSecret && (accessSecret.length < 32 || isWeakValue(accessSecret))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["JWT_ACCESS_SECRET"],
          message:
            "JWT_ACCESS_SECRET/JWT_SECRET must be at least 32 characters and not a default/weak secret in production",
        });
      }

      if (
        refreshSecret &&
        (refreshSecret.length < 32 || isWeakValue(refreshSecret))
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["JWT_REFRESH_SECRET"],
          message:
            "JWT_REFRESH_SECRET/JWT_SECRET must be at least 32 characters and not a default/weak secret in production",
        });
      }

      if (!hasDatabaseUrl) {
        if (!data.DB_PASSWORD || isWeakValue(data.DB_PASSWORD) || data.DB_PASSWORD.length < 8) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["DB_PASSWORD"],
            message:
              "DB_PASSWORD must be strong (>= 8 chars, non-default) in production/staging",
          });
        }
      } else {
        try {
          const parsedUrl = new URL(data.DATABASE_URL);
          if (!parsedUrl.password || isWeakValue(decodeURIComponent(parsedUrl.password))) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["DATABASE_URL"],
              message:
                "DATABASE_URL must include a strong non-default password in production/staging",
            });
          }
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["DATABASE_URL"],
            message: "DATABASE_URL must be a valid URL",
          });
        }
      }

      if (!data.FRONTEND_URL || !data.FRONTEND_URL.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["FRONTEND_URL"],
          message: "FRONTEND_URL is required in production/staging",
        });
      }

      if (!data.REDIS_URL || !data.REDIS_URL.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["REDIS_URL"],
          message: "REDIS_URL is required in production/staging",
        });
      }
    }
  });

const validateEnv = (rawEnv = process.env, { exitOnError = true } = {}) => {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const formattedErrors = result.error.issues.map((issue) => ({
      variable: issue.path.join(".") || "ENV",
      message: issue.message,
    }));

    if (exitOnError) {
      // Log directly to stderr before logger or other modules initialize
      console.error(
        "[FATAL] Invalid environment configuration:",
        JSON.stringify(formattedErrors, null, 2),
      );
      process.exit(1);
    }

    const err = new Error("Invalid environment configuration");
    err.issues = formattedErrors;
    throw err;
  }

  return result.data;
};

const env = validateEnv(process.env, { exitOnError: true });

module.exports = {
  env,
  validateEnv,
  isWeakValue,
  isProduction: env.NODE_ENV === "production",
  isTest: env.NODE_ENV === "test",
};
