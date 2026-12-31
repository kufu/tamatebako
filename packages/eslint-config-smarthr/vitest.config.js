import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['./test/**/*.test.js'],
    // 設定の読み込み(各プラグインのimport)に数秒かかる
    // CIで全パッケージのテストを並列に実行すると、既定の5秒を超えて失敗することがあるため延長する
    testTimeout: 30000,
  },
})
