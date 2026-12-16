import { defineConfig, devices } from '@playwright/test'
import { supabaseTestEnv } from './e2e/env'

const PORT = 3100
// Set E2E_BASE_URL to test a server that is already running, such as the
// Docker container; otherwise Playwright builds and starts one.
const externalBaseURL = process.env.E2E_BASE_URL
const baseURL = externalBaseURL ?? `http://localhost:${PORT}`
const supabase = supabaseTestEnv()

export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 2 : undefined,
    reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
    use: {
        baseURL,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    // Test the production build: the same standalone server the Docker image runs.
    webServer: externalBaseURL ? undefined : {
        command: 'npm run build && npm run start:standalone',
        url: `${baseURL}/login`,
        timeout: 180_000,
        reuseExistingServer: !process.env.CI,
        env: {
            PORT: String(PORT),
            HOSTNAME: 'localhost',
            NEXT_PUBLIC_SUPABASE_URL: supabase.url,
            NEXT_PUBLIC_SUPABASE_ANON_KEY: supabase.anonKey,
        },
    },
})
