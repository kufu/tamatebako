import eslint from './configs/eslint.js'
import prettier from './configs/prettier.js'
import react from './configs/react.js'
import typescript from './configs/typescript.js'
import smarthr from 'eslint-plugin-smarthr'

/**
 * NOTE: ESLint / oxlint 併用期間中は、ルールの追加・変更時に
 * oxlint-config-smarthr (packages/oxlint-config-smarthr/index.js) にも同じ修正を適用すること。
 *
 * @type {import('eslint').Linter.Config[]}
 */
export default [
  ...eslint,
  ...prettier,
  ...react,
  ...typescript,
  {
    name: 'eslint-config-smarthr/index',
    plugins: {
      smarthr
    },
    rules: {
      '@typescript-eslint/no-shadow': ['error'],
      '@typescript-eslint/no-var-requires': 'off',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          fixStyle: 'inline-type-imports',
        }
      ],
      '@typescript-eslint/no-import-type-side-effects': 'error',

      // https://github.com/typescript-eslint/typescript-eslint/blob/master/packages/eslint-plugin/docs/rules/no-shadow.md
      'no-shadow': 'off',

      // original rules
      'smarthr/a11y-anchor-has-href-attribute': 'error',
      'smarthr/a11y-aria-labelledby': 'error',
      'smarthr/a11y-clickable-element-has-text': 'error',
      'smarthr/a11y-form-control-in-form': 'error',
      'smarthr/a11y-heading-in-sectioning-content': 'error',
      'smarthr/a11y-help-link-with-support-href': 'error',
      'smarthr/a11y-image-has-alt-attribute': 'error',
      'smarthr/a11y-input-has-name-attribute': 'error',
      'smarthr/a11y-input-in-form-control': 'error',
      'smarthr/a11y-numbered-text-within-ol': 'error',
      'smarthr/a11y-prohibit-checkbox-or-radio-in-table-cell': 'error',
      'smarthr/a11y-prohibit-input-maxlength-attribute': 'error',
      'smarthr/a11y-prohibit-input-placeholder': 'error',
      'smarthr/a11y-prohibit-overflow-hidden': 'error',
      'smarthr/a11y-prohibit-sectioning-content-in-form': 'error',
      'smarthr/a11y-prohibit-useless-sectioning-fragment': 'error',
      'smarthr/a11y-scroller-has-tabindex': 'error',
      'smarthr/a11y-trigger-has-button': 'error',
      'smarthr/best-practice-for-async-current-target': 'error',
      'smarthr/best-practice-for-button-element': 'error',
      'smarthr/best-practice-for-consecutive-definition-list': 'error',
      'smarthr/best-practice-for-date': 'error',
      'smarthr/best-practice-for-data-test-attribute': 'off',
      'smarthr/best-practice-for-default-props': 'error',
      'smarthr/best-practice-for-interactive-element': 'error',
      'smarthr/best-practice-for-lazy-variable': ['error', { fix: false }],
      'smarthr/best-practice-for-layouts': 'error',
      'smarthr/best-practice-for-nested-attributes-array-index': 'error',
      'smarthr/best-practice-for-no-empty-jsx-expression': 'warn', // TODO: 2026/11にwarn導入。問題なければerrorに変更予定
      'smarthr/best-practice-for-no-unnecessary-variable': 'off',
      'smarthr/best-practice-for-object-props': 'error',
      'smarthr/best-practice-for-unstable-dependencies': 'error',
      'smarthr/best-practice-for-optional-chaining': 'error',
      'smarthr/best-practice-for-prohibit-import-smarthr-ui-local': 'error',
      'smarthr/best-practice-for-reduce-redundant-calls': 'error',
      'smarthr/best-practice-for-remote-trigger-dialog': 'error',
      'smarthr/best-practice-for-rest-parameters': ['warn', { fix: false }], // TODO: 2026/11にwarn導入。問題なければerrorに変更予定
      'smarthr/best-practice-for-spread-syntax': [ 'error', { fix: true } ],
      'smarthr/best-practice-for-tailwind-prohibit-root-margin': 'off',
      'smarthr/best-practice-for-tailwind-variants': 'off',
      'smarthr/best-practice-for-text-component': 'error',
      'smarthr/best-practice-for-unnesessary-early-return': 'off', // TODO: 2025/12に導入。導入したプロダクトの数に応じてerror化を検討予定
      'smarthr/component-name': 'error',
      'smarthr/design-system-guideline-bulk-action-row-button': 'error',
      'smarthr/design-system-guideline-prefer-panel': 'warn', // TODO: 2026/12にwarn導入。問題なければerrorに変更予定
      'smarthr/design-system-guideline-prohibit-dialog-button-icon': 'error',
      'smarthr/design-system-guideline-prohibit-disabled-while-pending': 'error',
      'smarthr/design-system-guideline-prohibit-double-icons': 'off',
      'smarthr/design-system-guideline-prohibit-information-panel-in-white-bg': 'error',
      'smarthr/design-system-guideline-prohibit-input-affix-interactive-element': 'error',
      'smarthr/design-system-guideline-table-in-panel': 'warn', // TODO: 2026/12にwarn導入。問題なければerrorに変更予定
      'smarthr/format-import-path': 'off',
      'smarthr/format-translate-component': 'off',
      'smarthr/no-import-other-domain': 'off',
      'smarthr/prohibit-export-array-type': 'error',
      'smarthr/prohibit-file-name': 'off',
      'smarthr/prohibit-import': 'off',
      'smarthr/prohibit-path-within-template-literal': 'off',
      'smarthr/require-barrel-import': 'error',
      'smarthr/require-declaration': 'off',
      'smarthr/require-export': 'off',
      'smarthr/require-i18n-text': 'error',
      'smarthr/require-i18n-translation-sync': 'error',
      'smarthr/require-import': 'off',
      'smarthr/require-safe-browser-translation': 'warn', // TODO: 2026/11にwarn導入。問題なければerrorに変更予定
      'smarthr/trim-props': 'error',
    }

  }
]

/**
 * smarthr-ui に移行したルールを案内するためのルール(smarthr/xxx)を、まとめて無効にする設定
 *
 * HINT: smarthr-ui のコンポーネントを前提にしているルールは smarthr-ui に移行しており、eslint-plugin-smarthr は
 * 同名のルールを「実行されると必ずエラーになる案内用のルール」として残している
 * - smarthr-ui を利用しているプロジェクトは、smarthr-ui が公開する推奨設定(smarthr-ui/eslint)を取り込む(案内用のルールも無効になる)
 * - smarthr-ui を利用していないプロジェクトは、この設定を取り込んで案内用のルールを無効にする
 * - 案内用のルールを持たないバージョンの eslint-plugin-smarthr では、何も設定しない
 *
 * @type {import('eslint').Linter.Config}
 */
export const withoutSmarthrUi = {
  name: 'eslint-config-smarthr/without-smarthr-ui',
  rules: Object.fromEntries((smarthr.movedToSmarthrUiRuleNames ?? []).map((name) => [`smarthr/${name}`, 'off'])),
}
