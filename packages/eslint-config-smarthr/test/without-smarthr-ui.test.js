import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  vi.resetModules()
  vi.doUnmock('eslint-plugin-smarthr')
})

test('withoutSmarthrUi は、eslint-plugin-smarthr が公開している案内用のルールをすべて無効にする', async () => {
  vi.doMock('eslint-plugin-smarthr', () => ({
    default: { rules: {}, movedToSmarthrUiRuleNames: ['a11y-trigger-has-button', 'component-name'] },
  }))

  const { withoutSmarthrUi } = await import('../index.js')

  expect(withoutSmarthrUi.rules).toEqual({
    'smarthr/a11y-trigger-has-button': 'off',
    'smarthr/component-name': 'off',
  })
})

test('案内用のルールを持たないバージョンの eslint-plugin-smarthr では、何も設定しない', async () => {
  vi.doMock('eslint-plugin-smarthr', () => ({ default: { rules: {} } }))

  const { withoutSmarthrUi } = await import('../index.js')

  expect(withoutSmarthrUi.rules).toEqual({})
})
