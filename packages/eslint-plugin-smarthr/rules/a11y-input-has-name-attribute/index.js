const fs = require('fs')

const JSON5 = require('json5')

const { generateSelectorRegexSource, REGEX_ARRAY_OPTION_SCHEMA } = require('../../libs/util')

const OPTION = (() => {
  const file = `${process.cwd()}/package.json`

  if (fs.existsSync(file)) {
    const packageConfig = JSON5.parse(fs.readFileSync(file)).dependencies

    return {
      react_hook_form: packageConfig ? 'react-hook-form' in packageConfig : false,
    }
  }

  return {}
})()

const NAME_ATTRIBUTE = 'JSXAttribute[name.name="name"]'
const RADIO_TYPE_ATTRIBUTE = 'JSXAttribute[name.name="type"][value.value="radio"]'
// HINT: 既定ではHTML要素と、汎用的な命名規約(末尾一致)のみを入力要素として扱う
// Checkbox・Comboboxは名称から入力要素であることが明確なため、汎用的な名称として扱う
// UIライブラリ固有のコンポーネント名はオプションで指定する
const INPUT_NAMES = '(I|^i)nput|(T|^t)extarea|(S|^s)elect|(Check|Combo)(B|b)ox'

const INPUT_NAME_REGEX = /^[a-zA-Z0-9_\[\]]+$/.toString()

const MESSAGE_PART_FORMAT = `"${INPUT_NAME_REGEX.toString()}"にmatchするフォーマットで命名してください`
const MESSAGE_UNDEFINED_NAME_PART = `
 - ブラウザの自動補完が有効化されるなどのメリットがあります
 - より多くのブラウザが自動補完を行える可能性を上げるため、${MESSAGE_PART_FORMAT}`

const SCHEMA = [
  {
    type: 'object',
    properties: {
      checkType: { type: 'string', enum: ['always', 'allow-spread-attributes'], default: 'always' },
      additionalInputComponentRegex: REGEX_ARRAY_OPTION_SCHEMA,
      additionalRadioComponentRegex: REGEX_ARRAY_OPTION_SCHEMA,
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
    const notHasSpreadAttribute =
      option.checkType == 'allow-spread-attributes'
        ? ':not(:has(JSXSpreadAttribute))'
        : OPTION.react_hook_form ? ':not(:has(JSXSpreadAttribute CallExpression[callee.name="register"]))' : ''

    const additionalInput = generateSelectorRegexSource('additionalInputComponentRegex', option.additionalInputComponentRegex)
    const additionalRadio = generateSelectorRegexSource('additionalRadioComponentRegex', option.additionalRadioComponentRegex)
    // HINT: 追加分は既定の名称と異なり末尾一致を強制しない(利用者が正規表現で一致方法を決められるようにする)
    const inputNameRegex = (...additionals) => `/${[`(${INPUT_NAMES})$`, ...additionals].filter(Boolean).join('|')}/`
    const radioComponent = additionalRadio ? `[name.name=/${additionalRadio}/],` : ''
    // HINT: additionalInputComponentRegexとadditionalRadioComponentRegexの両方に一致する場合、radio相当として扱う
    const notRadioComponent = additionalRadio ? `:not([name.name=/${additionalRadio}/])` : ''

    return {
      [`JSXOpeningElement[name.name=${inputNameRegex(additionalInput)}]${notRadioComponent}:not(:has(:matches(${NAME_ATTRIBUTE},${RADIO_TYPE_ATTRIBUTE})))${notHasSpreadAttribute}`]: (node) => {
        context.report({
          node,
          message: `${node.name.name} にname属性を指定してください${MESSAGE_UNDEFINED_NAME_PART}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute`,
        })
      },
      [`JSXOpeningElement:matches(${radioComponent}[name.name=/(I|^i)nput?$/]:has(${RADIO_TYPE_ATTRIBUTE})):not(:has(${NAME_ATTRIBUTE}))${notHasSpreadAttribute}`]: (node) => {
        context.report({
          node,
          message: `${node.name.name} にグループとなる他のinput[radio]と同じname属性を指定してください
 - 適切に指定することで同じname属性を指定したinput[radio]とグループが確立され、適切なキーボード操作を行えるようになります${MESSAGE_UNDEFINED_NAME_PART}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute`,
        })
      },
      [`JSXOpeningElement[name.name=${inputNameRegex(additionalInput, additionalRadio)}]${notHasSpreadAttribute} ${NAME_ATTRIBUTE}[value.value]:not([value.value=${INPUT_NAME_REGEX}])`]: (node) => {
        const value = node.value.value
        context.report({
          node,
          message: `${node.parent.name.name} のname属性の値(${value})はブラウザの自動補完が適切に行えない可能性があるため${MESSAGE_PART_FORMAT}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute`,
        })
      },
    }
  },
}
module.exports.schema = SCHEMA
