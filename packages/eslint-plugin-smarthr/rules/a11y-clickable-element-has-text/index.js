const { generateSelectorRegexSource, REGEX_ARRAY_OPTION_SCHEMA } = require('../../libs/util')

const SCHEMA = [
  {
    type: 'object',
    properties: {
      componentsWithText: { type: 'array', items: { type: 'string' }, default: [] },
      additionalTextComponentRegex: REGEX_ARRAY_OPTION_SCHEMA,
    },
    additionalProperties: false,
  }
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
    const componentsWithText = option.componentsWithText || []
    const customComponents = componentsWithText.length > 0 ? `|^(${componentsWithText.join('|')})` : ''
    // HINT: 内部で代替テキストを持つUIライブラリ固有のコンポーネント(ロゴなど)は、このオプションで指定する
    // 追加分は既定の名称と異なり末尾一致を強制しない(利用者が正規表現で一致方法を決められるようにする)
    const additionalText = generateSelectorRegexSource('additionalTextComponentRegex', option.additionalTextComponentRegex)
    const additionalTextComponents = additionalText ? `|${additionalText}` : ''

    return {
      [`JSXElement[openingElement.name.name=/((^b|B)utton|Anchor|Link|^a)/]:has(JSXClosingElement):not(:has(:matches(JSXAttribute[name.name=/^(text|alt|aria-label(ledby)?)$/]:not(:matches([value=null],[value.value=""])),JSXText,JSXExpressionContainer,JSXOpeningElement[name.name=/(Text|Message${customComponents})$${additionalTextComponents}/])))`]: (node) => {
        context.report({
          node,
          message: `a, buttonなどのクリッカブルな要素内にはテキストを設定してください
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-clickable-element-has-text
 - 要素内にアイコン、画像のみを設置する場合はaltなどの代替テキスト用属性を指定してください
  - SVG component の場合、altを属性として受け取れるようにした上で '<svg role="img" aria-label={alt}>' のように指定してください
 - クリッカブルな要素内に設置しているコンポーネントがテキストを含んでいる場合、"XxxxText" のように末尾に "Text" もしくは "Message" という名称を設定してください`,
        });
      },
    }
  },
}
module.exports.schema = SCHEMA
