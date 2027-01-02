import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['./test/**/*.test.js'],
    // oxlint(型情報つきの実行を含む)を子プロセスとして実行するため、既定の5秒では足りないことがある。
    // なお、子プロセスが応答しなくなった場合の打ち切りは、テスト側(spawnSync の timeout)で行っている
    // (spawnSync は Node.js の処理を止めるため、ここでの指定では打ち切れない)
    testTimeout: 60000,
    hookTimeout: 60000,
  },
})
