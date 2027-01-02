import { defineConfig } from 'oxlint'
import smarthrConfig from 'oxlint-config-smarthr'

// README の「使い方」の設定例と同じ内容
export default defineConfig({
  extends: [smarthrConfig],
  plugins: ['typescript', 'import', 'react', 'jsx-a11y'],
  jsPlugins: ['eslint-plugin-smarthr'],
})
