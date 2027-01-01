/**
 * 検査の対象にするaxeのルールのタグ
 * WCAG 2.0・2.1 の達成基準 A・AA に対応するルールだけを対象にする（達成基準に対応しないbest-practiceのルールは含めない）
 */
export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] as const

/**
 * 違反を検知した場合の扱い
 *
 * - `off`: 検査しない
 * - `todo`: 警告として報告する（テストは失敗しない）
 * - `error`: テストを失敗させる
 */
export type A11yTestMode = 'off' | 'todo' | 'error'

export interface A11yParametersOptions {
  /**
   * 違反を検知した場合の扱い
   * 全体は `error` のままにし、違反が残っているストーリーだけを個別に `todo` にする
   *
   * @default 'error'
   */
  test?: A11yTestMode
}

/**
 * `@storybook/addon-a11y` の検査の設定（`parameters.a11y`）を生成する
 *
 * ## 使い方
 *
 * ```typescript
 * // .storybook/preview.ts
 * import { createA11yParameters } from 'storybook-a11y-config-smarthr'
 *
 * export default {
 *   parameters: {
 *     a11y: createA11yParameters(),
 *   },
 * }
 * ```
 *
 * @param options 検査の設定
 * @returns `parameters.a11y` に設定する値
 */
export const createA11yParameters = ({ test = 'error' }: A11yParametersOptions = {}) => ({
  test,
  options: {
    runOnly: {
      type: 'tag' as const,
      values: [...WCAG_TAGS],
    },
  },
})
