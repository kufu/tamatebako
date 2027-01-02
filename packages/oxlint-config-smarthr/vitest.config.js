import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['./test/**/*.test.js'],
    // oxlint(型情報つきの実行を含む)を子プロセスとして実行するため、既定の5秒では足りないことがある
    testTimeout: 60000,
    hookTimeout: 60000,
  },
})
