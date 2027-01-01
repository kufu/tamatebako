import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  // package.jsonのexportsが指す dist/index.js・dist/index.d.ts を出力する
  // (指定しない場合、出力の拡張子が .mjs・.d.mts になる。storybook-focus-indicatorと揃えている)
  fixedExtension: false,
})
