import { defineConfig } from 'oxlint'
import smarthrConfig from 'oxlint-config-smarthr'

import { TYPE_AWARE_DEFAULT_RULES } from '../typeAwareDefaultRules.js'

// 利用側が、ルートの rules で共有設定の指定を上書きする場合
export default defineConfig({
  extends: [smarthrConfig],
  plugins: ['typescript', 'import', 'react', 'jsx-a11y'],
  jsPlugins: ['eslint-plugin-smarthr'],
  rules: {
    'prefer-const': 'off',
    ...Object.fromEntries(TYPE_AWARE_DEFAULT_RULES.map((name) => [name, 'error'])),
  },
})
