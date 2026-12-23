import { defineConfig } from 'vitest/config';

// Specs of the e2e shell/Node scripts. They run in a plain Node environment and
// are kept out of the Angular unit-test config, which only globs `src/`.
export default defineConfig({
  test: {
    include: ['e2e/scripts/**/*.spec.ts'],
    environment: 'node',
    globals: true,
  },
});
