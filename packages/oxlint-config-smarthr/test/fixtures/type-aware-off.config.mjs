import { defineConfig } from 'oxlint'
import smarthrConfig from 'oxlint-config-smarthr'

// 利用側が、型情報つきの実行を無効にする場合
export default defineConfig({
  extends: [smarthrConfig],
  plugins: ['typescript', 'import', 'react', 'jsx-a11y'],
  jsPlugins: ['eslint-plugin-smarthr'],
  options: { typeAware: false },
})
