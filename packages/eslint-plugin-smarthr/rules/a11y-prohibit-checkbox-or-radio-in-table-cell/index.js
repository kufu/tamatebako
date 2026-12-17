// FIXME: このルールは smarthr-ui で管理している（kufu/smarthr-ui の packages/smarthr-ui/eslint/rules/a11y-prohibit-checkbox-or-radio-in-table-cell）。
// ここにあるものは、smarthr-ui/eslint を公開していないバージョンの smarthr-ui を利用しているプロダクト向けに同梱しているコピーで、いずれ削除する。
// ルールの修正・変更は smarthr-ui 側で行うこと（libs/smarthr-ui-rules.js 参照）
/**
 * @type {import('@typescript-eslint/utils').TSESLint.RuleModule<''>}
 */
module.exports = {
  meta: {
    type: 'problem',
    fixable: 'code',
    schema: [],
    messages: {
      default: `{{cell}} の子孫に {{component}} を置くことはできません。代わりに {{preferred}} を使用してください。
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-prohibit-checkbox-or-radio-in-table-cell`,
    },
  },
  create(context) {
    return {
      'JSXElement[openingElement.name.name=/Td$/] JSXElement[openingElement.name.name=/Check(b|B)ox$/][children.length=0]': (node) => {
        context.report({
          node,
          messageId: 'default',
          data: {
            cell: 'Td',
            component: 'Checkbox',
            preferred: 'TdCheckbox',
          },
        })
      },
      'JSXElement[openingElement.name.name=/Td$/] JSXElement[openingElement.name.name=/RadioButton$/][children.length=0]': (node) => {
        context.report({
          node,
          messageId: 'default',
          data: {
            cell: 'Td',
            component: 'RadioButton',
            preferred: 'TdRadioButton',
          },
        })
      },
      'JSXElement[openingElement.name.name=/Th$/] JSXElement[openingElement.name.name=/Check(b|B)ox$/][children.length=0]': (node) => {
        context.report({
          node,
          messageId: 'default',
          data: {
            cell: 'Th',
            component: 'Checkbox',
            preferred: 'ThCheckbox',
          },
        })
      },
    }
  },
}

module.exports.schema = []
