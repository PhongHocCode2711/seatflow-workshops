import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  workers: 1,
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:8080',
    channel: process.env.CHROME_CHANNEL || undefined,
    viewport: { width: 1440, height: 1050 },
    reducedMotion: 'reduce',
    timezoneId: 'Asia/Ho_Chi_Minh'
  }
})
