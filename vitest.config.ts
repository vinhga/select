import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // Rewrites the stylesheet for older browsers, as most apps do when they build.
  css: { transformer: 'lightningcss' },
  // Found while the tests already run, these would bring a second copy of React.
  optimizeDeps: { include: ['react-dom/client', 'react-dom/server'] },
  test: {
    setupFiles: './test/setup.ts',
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({
        // Without this there are no scrollbars at all.
        launchOptions: { channel: 'chrome', ignoreDefaultArgs: ['--hide-scrollbars'] },
        actionTimeout: 3000,
      }),
      instances: [{ browser: 'chromium' }],
      screenshotFailures: false,
    },
  },
});
