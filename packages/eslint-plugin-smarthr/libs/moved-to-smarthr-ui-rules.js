// smarthr-ui に移行したルール
// HINT: smarthr-ui のコンポーネントを前提にしているルールは、smarthr-ui が smarthr-ui/eslint として公開している
// - 利用側は、smarthr-ui が公開する推奨設定を自身の設定に取り込み、smarthr-ui/xxx という名前のルールとして利用する
// - 本パッケージは、これらのルールに関与しない(smarthr-ui を探して読み込むこともしない)
// - この一覧は移行を案内するためのもので、smarthr-ui 側でルールが追加されても更新する必要はない
const MOVED_TO_SMARTHR_UI_RULE_NAMES = [
  'a11y-clickable-element-has-text',
  'a11y-form-control-in-form',
  'a11y-heading-in-sectioning-content',
  'a11y-help-link-with-support-href',
  'a11y-input-has-name-attribute',
  'a11y-input-in-form-control',
  'a11y-prohibit-checkbox-or-radio-in-table-cell',
  'a11y-prohibit-input-placeholder',
  'a11y-prohibit-sectioning-content-in-form',
  'a11y-prohibit-useless-sectioning-fragment',
  'a11y-scroller-has-tabindex',
  'a11y-trigger-has-button',
  'autofixer-smarthr-ui-migration',
  'best-practice-for-button-element',
  'best-practice-for-consecutive-definition-list',
  'best-practice-for-default-props',
  'best-practice-for-interactive-element',
  'best-practice-for-layouts',
  'best-practice-for-object-props',
  'best-practice-for-remote-trigger-dialog',
  'best-practice-for-response-message',
  'best-practice-for-text-component',
  'component-name',
  'design-system-guideline-bulk-action-row-button',
  'design-system-guideline-prefer-panel',
  'design-system-guideline-prohibit-dialog-button-icon',
  'design-system-guideline-prohibit-disabled-while-pending',
  'design-system-guideline-prohibit-double-icons',
  'design-system-guideline-prohibit-information-panel-in-white-bg',
  'design-system-guideline-prohibit-input-affix-interactive-element',
  'design-system-guideline-table-in-panel',
  'require-safe-browser-translation',
]

const MIGRATION_GUIDE_URL = 'https://github.com/kufu/smarthr-ui/tree/master/packages/smarthr-ui/eslint'

/**
 * smarthr-ui に移行したルールと同名の、移行を案内するためのルールを返す
 * - 実行されると、必ずエラーを報告する
 * - eslint-config-smarthr / oxlint-config-smarthr は、これらのルールを有効にしたままにしている
 *   - smarthr-ui が公開する推奨設定を取り込んでいないプロジェクトで、対象のルールによるチェックが
 *     気づかないまま行われなくなることを防ぐため
 *   - smarthr-ui が公開する推奨設定は、これらのルールを無効にする
 * - FIXME: 利用側の移行が進んだ段階で削除する予定。削除する際は、以下の順序で行うこと
 *   1. smarthr-ui が公開する推奨設定から、これらのルールを無効にする指定を削除する
 *   2. その smarthr-ui が利用側に行き渡ってから、本パッケージからこれらのルールを削除する
 *   (oxlint は、プラグインに存在しないルールを設定すると、無効(off)の指定でも設定の読み込みに失敗するため)
 * @returns {Record<string, import('eslint').Rule.RuleModule>}
 */
const generateMovedToSmarthrUiRules = () => {
  const result = {}

  for (const name of MOVED_TO_SMARTHR_UI_RULE_NAMES) {
    result[name] = {
      meta: {
        type: 'problem',
        // HINT: 移行前のオプションが指定されていても、オプションの検証で失敗させずに案内を表示する
        schema: false,
      },
      create: (context) => ({
        Program: (node) => {
          context.report({
            node,
            message: `smarthr/${name} は smarthr-ui に移行しました。smarthr-ui が公開する推奨設定を取り込み、smarthr-ui/${name} を利用してください。
 - 詳細: ${MIGRATION_GUIDE_URL}
 - smarthr-ui が公開する推奨設定は、smarthr/${name} を無効にします。取り込んだあとにこのエラーが表示される場合は、以下を確認してください
   - 推奨設定を、eslint-config-smarthr / oxlint-config-smarthr より後に指定しているか
   - 自身の設定で smarthr/${name} を指定していないか
 - smarthr-ui を利用していないプロジェクトでは、eslint-config-smarthr / oxlint-config-smarthr が公開する withoutSmarthrUi を設定に追加し、このルールを無効にしてください`,
          })
        },
      }),
    }
  }

  return result
}

module.exports = { MOVED_TO_SMARTHR_UI_RULE_NAMES, generateMovedToSmarthrUiRules }
