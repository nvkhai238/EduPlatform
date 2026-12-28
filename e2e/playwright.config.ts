import { defineConfig, devices } from "@playwright/test";

// Every E2E process uses its own ports and the *_test database, so a dev server can keep running.
const DATABASE_URL = process.env.E2E_DATABASE_URL || "postgresql://eduplatform:eduplatform123@localhost:5432/eduplatform_test";
const VNPAY = { VNPAY_TMN_CODE: "E2ETMN", VNPAY_HASH_SECRET: "E2E-SECRET" };

const backendEnv = {
  DATABASE_URL,
  JWT_SECRET: "e2e-jwt-secret",
  NODE_ENV: "test",
  CORS_ORIGIN: "http://localhost:5174",
  ...VNPAY,
  VNPAY_URL: "http://localhost:4010/vnpay",
  VNPAY_RETURN_URL: "http://localhost:5174/payment/result",
  RECAPTCHA_SECRET_KEY: "",
  GOOGLE_CLIENT_ID: "",
  // Blank values win over backend/.env, so tests never reach a real embedding or mail provider.
  EMBEDDING_API_KEY: "",
  EMBEDDING_BASE_URL: "",
  SMTP_HOST: "",
  // Every test signs up its own learner from the same address.
  SIGNUP_LIMIT: "1000",
};

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { outputFolder: "report", open: "never" }]],
  outputDir: "test-results",
  use: {
    baseURL: "http://localhost:5174",
    storageState: {
      cookies: [],
      origins: [{ origin: "http://localhost:5174", localStorage: [{ name: "eduplatform-lang", value: "en" }] }],
    },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node fixtures/fake-llm.js",
      url: "http://localhost:4010/health",
      env: { FAKE_LLM_PORT: "4010", BACKEND_URL: "http://localhost:3100", ...VNPAY },
      reuseExistingServer: false,
    },
    {
      command: "node scripts/start-backend.js",
      url: "http://localhost:3100/health",
      timeout: 120_000,
      env: {
        ...backendEnv,
        PORT: "3100",
        E2E_RESET_DB: "true",
        LLM_ORDER: "primary",
        LLM_API_KEY: "e2e-fake-key",
        LLM_BASE_URL: "http://localhost:4010/v1",
        LLM_MODEL: "fake-model",
        EMBEDDING_MODEL: "fake-embedding",
      },
      reuseExistingServer: false,
    },
    {
      // Same database, no LLM key: proves the tutor still answers in offline mode.
      command: "node scripts/start-backend.js",
      url: "http://localhost:3101/health",
      timeout: 120_000,
      env: { ...backendEnv, PORT: "3101", LLM_ORDER: "primary", LLM_API_KEY: "", OPENAI_API_KEY: "" },
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --port 5174 --strictPort",
      cwd: "../frontend",
      url: "http://localhost:5174",
      env: { API_PROXY_TARGET: "http://localhost:3100", VITE_API_URL: "", VITE_GOOGLE_CLIENT_ID: "", VITE_RECAPTCHA_SITE_KEY: "" },
      reuseExistingServer: false,
    },
  ],
});
