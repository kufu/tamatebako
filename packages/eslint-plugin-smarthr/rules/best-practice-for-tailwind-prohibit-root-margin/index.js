const SCHEMA = []

// HINT: classのprefix(shr-など)は変わる可能性があるため、特定のprefixに依存せず判定する
// - prefixは「英小文字始まりの英小文字・数字からなる1語 + ハイフン」が0〜1回のみ許容する
// - scroll-mt-4 などのscroll-marginは外側への余白ではないため対象外
// - item-m-large のようなtailwindcssと無関係なclassを誤検知しないよう、値はtailwindcssの余白として解釈できる形式に限定する
//   - 数値(4, 0.5)、任意の値([10px], (--foo))、キーワード(auto, px, em)
const REGEX_MARGIN_CLASS = /^(?!scroll-)([a-z][a-z0-9]*-)?m[trbl]?-(\d|\[|\(|(auto|px|em)$)/
const REGEX_SPACES = /\s+/

// HINT: 属性として渡されたJSX(suffix={<span className="ml-2" />} など)はルート要素ではないため、JSXOpeningElement直下の属性のみを対象にする
const SELECTOR_ROOT_CLASS_NAME =
  ':matches(ArrowFunctionExpression,FunctionDeclaration,ReturnStatement) > JSXElement > JSXOpeningElement > JSXAttribute[name.name="className"][value.type="Literal"]'

const hasMarginClass = (value) =>
  typeof value === 'string' && value.split(REGEX_SPACES).some((klass) => REGEX_MARGIN_CLASS.test(klass))

/**
 * @type {import('@typescript-eslint/utils').TSESLint.RuleModule}
 */
module.exports = {
  meta: {
    type: 'problem',
    schema: SCHEMA,
  },
  create(context) {
    return {
      [SELECTOR_ROOT_CLASS_NAME]: (node) => {
        if (!hasMarginClass(node.value.value)) {
          return
        }

        context.report({
          node,
          message: `コンポーネントのルート要素に外側への余白（margin）を設定しないでください。外側の余白は使用する側で制御するべきです。
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/best-practice-for-tailwind-prohibit-root-margin`,
        })
      },
    }
  },
}

module.exports.schema = SCHEMA
