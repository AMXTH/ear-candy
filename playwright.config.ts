import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  use: { baseURL: 'http://localhost:5174/ear-candy/', launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {} },
  webServer: { command: 'npx vite --port 5174 --strictPort', url: 'http://localhost:5174/ear-candy/', reuseExistingServer: true, timeout: 60_000 },
});
