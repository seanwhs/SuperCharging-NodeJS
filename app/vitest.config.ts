import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.spec.ts'],
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 30000,
    pool: 'forks',
    poolOptions: {
      forks: { singleFork: false },
    },
    // Each spec file runs in its own fork with its own module registry, so
    // every file gets a fresh in-memory database.
    env: {
      LOG_LEVEL: 'silent',
    },
  },
});
