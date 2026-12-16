import { defineConfig } from 'vitest/config'

export default defineConfig({
    test: {
        environment: 'node',
        include: ['app/**/*.test.ts'],
        coverage: {
            provider: 'v8',
            include: ['app/dashboard/autoSaveQueue.ts', 'app/dashboard/tableUtils.ts', 'app/dashboard/insights.ts'],
            reporter: ['text', 'html'],
        },
    },
})
