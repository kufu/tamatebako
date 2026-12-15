const { generateSelectorRegexSource, REGEX_ARRAY_OPTION_SCHEMA } = require('../../libs/util')

const PLACEHOLDER_ATTRIBUTE = 'JSXAttribute[name.name="placeholder"]'
// HINT: 既定ではHTML要素と、汎用的な命名規約(末尾一致)のみを入力要素として扱う
// Comboboxは名称から入力要素であることが明確なため、汎用的な名称として扱う
// UIライブラリ固有のコンポーネント名・属性名はオプションで指定する
const INPUT_NAMES = '(I|^i)nput|(T|^t)extarea|Combo(B|b)ox'

const DETAIL_LINK = `
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-prohibit-input-placeholder`

// HINT: セレクタ内の正規表現にそのまま埋め込むため、属性名として利用できる文字のみ許容する
const ATTRIBUTE_NAMES_SCHEMA = {
  type: 'array',
  items: { type: 'string', pattern: '^[A-Za-z_][A-Za-z0-9_-]*$' },
  minItems: 1,
  uniqueItems: true,
}

const SCHEMA = [
  {
    type: 'object',
    properties: {
      additionalInputComponentRegex: REGEX_ARRAY_OPTION_SCHEMA,
      componentAttributeRules: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            componentRegex: { type: 'string', minLength: 1 },
            allowWithAttributes: ATTRIBUTE_NAMES_SCHEMA,
            prohibitWithAttributes: ATTRIBUTE_NAMES_SCHEMA,
          },
          required: ['componentRegex'],
          anyOf: [{ required: ['allowWithAttributes'] }, { required: ['prohibitWithAttributes'] }],
          additionalProperties: false,
        },
      },
    },
    additionalProperties: false,
  },
]

const generateInputMessage = (name) =>
  `${name} にはplaceholder属性は設定せず、別途ヒント用要素の利用を検討してください。(例: '<div><${name} /><Hint>ヒント</Hint></div>')${DETAIL_LINK}`
const generateAttributesSelector = (attributes) => `JSXAttribute[name.name=/^(${attributes.join('|')})$/]`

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

    // HINT: 追加分は既定の名称と異なり末尾一致を強制しない(利用者が正規表現で一致方法を決められるようにする)
    const inputName = `[name.name=/(${INPUT_NAMES})$${additionalInput ? `|${additionalInput}` : ''}/]`
    const handlers = {}
    // HINT: componentAttributeRulesに一致するものは専用のチェックを行うため、通常の入力要素としてはチェックしない
    // 複数のruleに一致する場合は、先に指定されたruleのみ適用する
    let notRuleComponents = ''

    ;(option.componentAttributeRules || []).forEach(({ componentRegex, allowWithAttributes = [], prohibitWithAttributes = [] }, index) => {
      const componentName = `[name.name=/${generateSelectorRegexSource(`componentAttributeRules[${index}].componentRegex`, [componentRegex])}/]`
      const component = `JSXOpeningElement${componentName}${notRuleComponents}`

      notRuleComponents += `:not(${componentName})`

      if (prohibitWithAttributes.length > 0) {
        handlers[`${component}:has(> ${generateAttributesSelector(prohibitWithAttributes)}) > ${PLACEHOLDER_ATTRIBUTE}`] = (node) => {
          const attribute = node.parent.attributes.find((a) => a.type === 'JSXAttribute' && prohibitWithAttributes.includes(a.name.name))

          context.report({
            node,
            message: `${node.parent.name.name} には${attribute.name.name}が設定されているため、placeholder属性を閲覧出来ません。削除してください。${DETAIL_LINK}`,
          })
        }
      }

      handlers[`${component}:not(:has(> ${generateAttributesSelector([...allowWithAttributes, ...prohibitWithAttributes])})) > ${PLACEHOLDER_ATTRIBUTE}`] = (node) => {
        const name = node.parent.name.name

        context.report({
          node,
          message:
            allowWithAttributes.length > 0
              ? `${name} にはplaceholder属性を単独で設定せず、以下のいずれかの対応を検討してください。${DETAIL_LINK}
 - ${allowWithAttributes.join('、')} 属性で説明できる内容の場合、placeholder属性から変更、もしくは併用してください。
 - 上記以外の説明を行いたい場合、ヒント用要素を設置してください。(例: '<div><${name} /><Hint>ヒント</Hint></div>')`
              : generateInputMessage(name),
        })
      }
    })

    handlers[`JSXOpeningElement${inputName}${notRuleComponents} > ${PLACEHOLDER_ATTRIBUTE}`] = (node) => {
      context.report({
        node,
        message: generateInputMessage(node.parent.name.name),
      })
    }

    return handlers
  },
}
module.exports.schema = SCHEMA
