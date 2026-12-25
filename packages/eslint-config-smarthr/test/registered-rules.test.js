import { expect, test, vi } from 'vitest'

// smarthr-ui を利用していないプロジェクトなど、一部のルールが登録されていない eslint-plugin-smarthr
vi.mock('eslint-plugin-smarthr', () => ({
  default: {
    rules: {
      'best-practice-for-date': {},
      'trim-props': {},
    },
  },
}))

test('eslint-plugin-smarthr に登録されているルールのみ設定する', async () => {
  const { default: configs } = await import('../index.js')
  const { rules } = configs.find(({ name }) => name === 'eslint-config-smarthr/index')
  const smarthrRuleNames = Object.keys(rules).filter((name) => name.startsWith('smarthr/'))

  expect(smarthrRuleNames).toEqual(['smarthr/best-practice-for-date', 'smarthr/trim-props'])
  // eslint-plugin-smarthr 以外のルールは対象外
  expect(rules['@typescript-eslint/no-shadow']).toEqual(['error'])
})
