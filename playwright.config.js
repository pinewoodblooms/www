import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    use: {
        baseURL: 'http://127.0.0.1:4175',
        serviceWorkers: 'block',
        launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
    },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
        { name: 'phone', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    ],
    webServer: {
        command: 'python3 -m http.server 4175 --bind 127.0.0.1',
        url: 'http://127.0.0.1:4175',
        reuseExistingServer: !process.env.CI,
    },
});
