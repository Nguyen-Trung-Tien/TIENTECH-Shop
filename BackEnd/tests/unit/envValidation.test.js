const { validateEnv } = require("../../src/config/env");

describe("Env Validation (Fail-Fast Zod Schema)", () => {
  test("fails when JWT_SECRET / JWT_ACCESS_SECRET is missing in production", () => {
    expect(() =>
      validateEnv(
        {
          NODE_ENV: "production",
          DATABASE_URL: "mysql://admin:StrongPass123!@db.example.com:3306/shop",
          FRONTEND_URL: "https://tientech.shop",
          REDIS_URL: "redis://redis.example.com:6379",
        },
        { exitOnError: false },
      ),
    ).toThrow("Invalid environment configuration");
  });

  test("fails when both DATABASE_URL and discrete DB_* vars are missing in production", () => {
    expect(() =>
      validateEnv(
        {
          NODE_ENV: "production",
          JWT_SECRET: "a_very_strong_jwt_secret_at_least_32_characters_long",
          FRONTEND_URL: "https://tientech.shop",
          REDIS_URL: "redis://redis.example.com:6379",
        },
        { exitOnError: false },
      ),
    ).toThrow("Invalid environment configuration");
  });

  test("fails when DB_PASSWORD or JWT_SECRET is weak in production", () => {
    expect(() =>
      validateEnv(
        {
          NODE_ENV: "production",
          DB_HOST: "127.0.0.1",
          DB_USERNAME: "root",
          DB_DATABASE_NAME: "tientech_shop",
          DB_PASSWORD: "123456",
          JWT_SECRET: "123456",
          FRONTEND_URL: "https://tientech.shop",
          REDIS_URL: "redis://redis.example.com:6379",
        },
        { exitOnError: false },
      ),
    ).toThrow("Invalid environment configuration");
  });

  test("passes with valid production env using DATABASE_URL and strong JWT_SECRET", () => {
    const parsed = validateEnv(
      {
        NODE_ENV: "production",
        DATABASE_URL: "mysql://admin:StrongPass123!@db.example.com:3306/shop",
        JWT_SECRET: "super_secure_production_jwt_secret_key_32_plus_chars",
        FRONTEND_URL: "https://tientech.shop",
        REDIS_URL: "redis://redis.example.com:6379",
      },
      { exitOnError: false },
    );

    expect(parsed.NODE_ENV).toBe("production");
    expect(parsed.PORT).toBe(8080);
  });

  test("calls process.exit(1) when exitOnError is true and env is invalid", () => {
    const exitSpy = jest.spyOn(process, "exit").mockImplementation(() => {
      throw new Error("PROCESS_EXIT_1");
    });
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    expect(() =>
      validateEnv({ NODE_ENV: "production" }, { exitOnError: true }),
    ).toThrow("PROCESS_EXIT_1");

    expect(exitSpy).toHaveBeenCalledWith(1);
    exitSpy.mockRestore();
    errorSpy.mockRestore();
  });
});
