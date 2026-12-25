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
  const { default: config } = await import('../index.js')
  const smarthrRuleNames = Object.keys(config.rules).filter((name) => name.startsWith('eslint-plugin-smarthr/'))

  expect(smarthrRuleNames).toEqual(['eslint-plugin-smarthr/best-practice-for-date', 'eslint-plugin-smarthr/trim-props'])
  // eslint-plugin-smarthr 以外のルールは対象外
  expect(config.rules['constructor-super']).toBe('error')
})
