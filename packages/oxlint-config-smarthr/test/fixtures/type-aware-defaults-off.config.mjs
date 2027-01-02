import { defineConfig } from 'oxlint'
import smarthrConfig from 'oxlint-config-smarthr'

import { TYPE_AWARE_DEFAULT_RULES } from '../typeAwareDefaultRules.js'

// 利用側が、oxlint が既定で有効にする型情報つきのルールを、ルートの rules で無効にする場合
// (README の「検知が多い場合」の書き方。検知が多いルールを一時的に無効にして、段階的に対応する)
export default defineConfig({
  extends: [smarthrConfig],
  plugins: ['typescript', 'import', 'react', 'jsx-a11y'],
  jsPlugins: ['eslint-plugin-smarthr'],
  rules: Object.fromEntries(TYPE_AWARE_DEFAULT_RULES.map((name) => [name, 'off'])),
})
