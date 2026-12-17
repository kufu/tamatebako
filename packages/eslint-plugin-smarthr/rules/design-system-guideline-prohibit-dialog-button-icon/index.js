// FIXME: このルールは smarthr-ui で管理している（kufu/smarthr-ui の packages/smarthr-ui/eslint/rules/design-system-guideline-prohibit-dialog-button-icon）。
// ここにあるものは、smarthr-ui/eslint を公開していないバージョンの smarthr-ui を利用しているプロダクト向けに同梱しているコピーで、いずれ削除する。
// ルールの修正・変更は smarthr-ui 側で行うこと（libs/smarthr-ui-rules.js 参照）
const SCHEMA = []

/**
 * @type {import('@typescript-eslint/utils').TSESLint.RuleModule<''>}
 */
module.exports = {
  meta: {
    type: 'problem',
    schema: SCHEMA,
  },
  create(context) {
    return {
      'JSXOpeningElement[name.name=/Dialog$/] JSXAttribute[name.name=/^(actionText|submitLabel|(submit|close|back)Button)$/] JSXExpressionContainer JSXOpeningElement[name.name=/Icon$/]': (node) => {
        context.report({
          node,
          message: `Dialogのボタンテキストにアイコンコンポーネントを含めることはできません。
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/design-system-guideline-prohibit-dialog-button-icon
 - デザインシステムのガイドラインでは、Dialogのボタンはテキストのみとすることが推奨されています
 - アイコンを使用する場合は、ボタンの外側に配置してください`,
        })
      },
    }
  },
}
module.exports.schema = SCHEMA
