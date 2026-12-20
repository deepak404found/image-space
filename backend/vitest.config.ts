import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    testTimeout: 60000,
    hookTimeout: 60000,
    fileParallelism: false,
    env: { NODE_ENV: 'test', UPLOAD_DIR: './uploads-test' },
  },
});
