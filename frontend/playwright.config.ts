import { defineConfig, devices } from '@playwright/test';

/**
 * Configuración Playwright para los tests E2E del tablero Kanban de posiciones.
 *
 * Los specs de `e2e/` mockean el backend (`:3010`) con `page.route`, por lo que
 * SOLO necesitan el frontend de CRA en `:3000`. El bloque `webServer` lo levanta
 * automáticamente (BROWSER=none evita que CRA abra un navegador real).
 *
 * Para correr contra el backend real en su lugar, ver README de los tests:
 * docker-compose up -d → prisma migrate → seed.ts → backend dev → quitar los mocks.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { BROWSER: 'none' },
  },
});
