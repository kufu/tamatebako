// FIXME: このルールは smarthr-ui で管理している（kufu/smarthr-ui の packages/smarthr-ui/eslint/rules/design-system-guideline-bulk-action-row-button）。
// ここにあるものは、smarthr-ui/eslint を公開していないバージョンの smarthr-ui を利用しているプロダクト向けに同梱しているコピーで、いずれ削除する。
// ルールの修正・変更は smarthr-ui 側で行うこと（libs/smarthr-ui-rules.js 参照）
const SCHEMA = []

// aタグやLinkコンポーネントを使用している場合
const DO_NOT_USE_LINK = `BulkActionRow内では「Button」コンポーネントを使用してください。
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/design-system-guideline-bulk-action-row-button
 - BulkActionRowは一括操作用の領域であり、内部のクリッカブルな要素は画面遷移以外の動作を担います。
 - a要素、AnchorButton、Linkは画面遷移を示すセマンティックなマークアップのため、BulkActionRow内では不適切です。
 - もし「すべてのオブジェクトを選択」ボタンの実装であれば、Button[variant="tertiary"]を使用してください。
 - 参考:
  - https://smarthr.design/products/design-patterns/table-bulk-action/#h4-2
  - https://smarthr.design/products/components/table/#h3-2`

// XxxxButtonパターンのコンポーネントを使用している場合
const DO_NOT_USE_PREFIXED_BUTTON = `BulkActionRow内では「Button」コンポーネントのみを使用してください。
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/design-system-guideline-bulk-action-row-button
 - XxxxButtonのようにprefixが付いたButtonコンポーネント（AnchorButton、StyledButtonなど）は使用しないでください。
 - もし「すべてのオブジェクトを選択」ボタンの実装であれば、Button[variant="tertiary"]を使用してください。
 - 参考:
  - https://smarthr.design/products/design-patterns/table-bulk-action/#h4-2
  - https://smarthr.design/products/components/table/#h3-2`

// buttonタグを使用している場合
const DO_NOT_USE_BUTTON_TAG = `BulkActionRow内では「Button」コンポーネントのみを使用してください。
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/design-system-guideline-bulk-action-row-button
 - buttonタグは使用しないでください。
 - もし「すべてのオブジェクトを選択」ボタンの実装であれば、Button[variant="tertiary"]を使用してください。
 - 参考:
  - https://smarthr.design/products/design-patterns/table-bulk-action/#h4-2
  - https://smarthr.design/products/components/table/#h3-2`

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
      // BulkActionRow内でaタグやLinkコンポーネントを使用している場合
      'JSXElement[openingElement.name.name=/BulkActionRow$/] JSXElement[openingElement.name.name=/^a$|Link$/]'(node) {
        context.report({
          node: node.openingElement,
          message: DO_NOT_USE_LINK,
        })
      },

      // BulkActionRow内でprefixが付いたButtonコンポーネントを使用している場合
      'JSXElement[openingElement.name.name=/BulkActionRow$/] JSXElement[openingElement.name.name=/.+Button$/]'(node) {
        context.report({
          node: node.openingElement,
          message: DO_NOT_USE_PREFIXED_BUTTON,
        })
      },
      // BulkActionRow内でbuttonタグを使用している場合
      'JSXElement[openingElement.name.name=/BulkActionRow$/] JSXElement[openingElement.name.name=/button$/]'(node) {
        context.report({
          node: node.openingElement,
          message: DO_NOT_USE_BUTTON_TAG,
        })
      },
    }
  },
}

module.exports.schema = SCHEMA
