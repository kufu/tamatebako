const { generateSelectorRegexSource, REGEX_ARRAY_OPTION_SCHEMA } = require('../../libs/util')

const PLACEHOLDER_ATTRIBUTE = 'JSXAttribute[name.name="placeholder"]'
const DEFAULT_ITEM_ATTRIBUTE = 'JSXAttribute[name.name="defaultItem"]'
// HINT: 既定ではHTML要素と、汎用的な命名規約(末尾一致)のみを入力要素として扱う
// UIライブラリ固有のコンポーネント名はオプションで指定する
const INPUT_NAMES = '(I|^i)nput|(T|^t)extarea'

const SCHEMA = [
  {
    type: 'object',
    properties: {
      additionalInputComponentRegex: REGEX_ARRAY_OPTION_SCHEMA,
      additionalComboboxComponentRegex: REGEX_ARRAY_OPTION_SCHEMA,
      additionalSearchInputComponentRegex: REGEX_ARRAY_OPTION_SCHEMA,
    },
    additionalProperties: false,
  },
]

/**
 * @type {import('@typescript-eslint/utils').TSESLint.RuleModule<''>}
 */
module.exports = {
  meta: {
    type: 'problem',
    schema: SCHEMA,
  },
  create(context) {
    const option = context.options[0] || {}
    const additionalInput = generateSelectorRegexSource('additionalInputComponentRegex', option.additionalInputComponentRegex)
    const additionalCombobox = generateSelectorRegexSource('additionalComboboxComponentRegex', option.additionalComboboxComponentRegex)
    const additionalSearchInput = generateSelectorRegexSource(
      'additionalSearchInputComponentRegex',
      option.additionalSearchInputComponentRegex,
    )

    // HINT: 追加分は既定の名称と異なり末尾一致を強制しない(利用者が正規表現で一致方法を決められるようにする)
    const inputName = `[name.name=/(${INPUT_NAMES})$${additionalInput ? `|${additionalInput}` : ''}/]`
    // HINT: コンボボックス・検索用の入力要素として指定されたものは専用のチェックを行うため、通常の入力要素としてはチェックしない
    const notSpecialInput = [additionalCombobox, additionalSearchInput]
      .filter(Boolean)
      .map((regex) => `:not([name.name=/${regex}/])`)
      .join('')

    const handlers = {
      [`JSXOpeningElement${inputName}${notSpecialInput} ${PLACEHOLDER_ATTRIBUTE}`]: (node) => {
        const name = node.parent.name.name

        context.report({
          node,
          message: `${name} にはplaceholder属性は設定せず、別途ヒント用要素の利用を検討してください。(例: '<div><${name} /><Hint>ヒント</Hint></div>')
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-prohibit-input-placeholder`,
        })
      },
    }

    if (additionalCombobox) {
      const comboboxElement = `JSXOpeningElement[name.name=/${additionalCombobox}/]`

      handlers[`${comboboxElement}:has(${DEFAULT_ITEM_ATTRIBUTE}) ${PLACEHOLDER_ATTRIBUTE}`] = (node) => {
        context.report({
          node,
          message: `${node.parent.name.name} にはdefaultItemが設定されているため、placeholder属性を閲覧出来ません。削除してください。
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-prohibit-input-placeholder`,
        })
      }
      handlers[
        `${comboboxElement}:not(:has(${DEFAULT_ITEM_ATTRIBUTE}, JSXAttribute[name.name="dropdownHelpMessage"])) ${PLACEHOLDER_ATTRIBUTE}`
      ] = (node) => {
        const name = node.parent.name.name

        context.report({
          node,
          message: `${name} にはplaceholder属性は設定せず、以下のいずれか、もしくは組み合わせての対応を検討してください。
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-prohibit-input-placeholder
 - 選択肢をどんな値で絞り込めるかの説明をしたい場合は dropdownHelpMessage 属性に変更してください。
 - 空の値の説明のためにplaceholderを利用している場合は defaultItem 属性に変更してください。
 - 上記以外の説明を行いたい場合、ヒント用要素を設置してください。(例: '<div><${name} /><Hint>ヒント</Hint></div>')`,
        })
      }
    }

    if (additionalSearchInput) {
      handlers[
        `JSXOpeningElement[name.name=/${additionalSearchInput}/]:not(:has(JSXAttribute[name.name="tooltipMessage"])) ${PLACEHOLDER_ATTRIBUTE}`
      ] = (node) => {
        const inputName = node.parent.name.name
        context.report({
          node,
          message: `${inputName} にはplaceholder属性を単独で利用せず、tooltipMessageオプションのみ、もしくはplaceholderとtooltipMessageの併用を検討してください。 (例: '<${inputName} tooltipMessage="ヒント" />', '<${inputName} tooltipMessage={hint} placeholder={hint} />')
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-prohibit-input-placeholder`,
        })
      }
    }

    return handlers
  },
}
module.exports.schema = SCHEMA
