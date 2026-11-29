import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    // Headless Chromium only draws WebGL (the hero effect) on the software backend.
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] },
  },
  webServer: {
    command: 'python3 -m http.server 4173 --directory public',
    port: 4173,
    reuseExistingServer: true,
  },
});
