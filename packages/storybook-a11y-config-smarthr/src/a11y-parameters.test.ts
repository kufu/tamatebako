import { describe, expect, it } from 'vitest'

import { WCAG_TAGS, createA11yParameters } from './a11y-parameters'

describe('createA11yParameters', () => {
  it('指定がない場合、違反を警告として扱う', () => {
    expect(createA11yParameters().test).toBe('todo')
  })

  it('testを指定した場合、その値を設定する', () => {
    expect(createA11yParameters({ test: 'error' }).test).toBe('error')
    expect(createA11yParameters({ test: 'off' }).test).toBe('off')
  })

  it('WCAG 2.0・2.1 の A・AA に対応するルールだけを検査の対象にする', () => {
    expect(createA11yParameters().options.runOnly).toEqual({
      type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    })
  })

  it('返した値を変更しても、次に生成する値に影響しない', () => {
    createA11yParameters().options.runOnly.values.push('best-practice' as (typeof WCAG_TAGS)[number])

    expect(createA11yParameters().options.runOnly.values).toEqual([...WCAG_TAGS])
  })
})
