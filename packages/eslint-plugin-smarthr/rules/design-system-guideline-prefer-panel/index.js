const SCHEMA = []

// HINT: classのprefix(shr-など)は変わる可能性があるため、末尾が一致するかどうかで判定する
const REGEX_BG_WHITE_CLASS = /(^|[-!])bg-white$/
const REGEX_ROUNDED_CLASS = /(^|[-!])rounded-(m|l)$/
const REGEX_SHADOW_LAYER_CLASS = /(^|[-!])shadow-layer-([0-4])$/
const REGEX_SPACES = /\s+/

// HINT: フォーム部品・ボタンはPanelではなく、それぞれ専用のコンポーネントを利用するべきため対象外
const NATIVE_ELEMENT = 'JSXOpeningElement[name.name=/^[a-z]/]:not([name.name=/^(button|input|select|textarea)$/])'
const SELECTOR_CLASS_NAME = `${NATIVE_ELEMENT} > JSXAttribute[name.name="className"]`

const DETAIL_LINK = `
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/design-system-guideline-prefer-panel`

// HINT: hover:, sp: などの修飾子付きのclassは、常に適用されるスタイルではないため対象外
const isPlainClass = (className) => className && !className.includes(':')
const pushClasses = (classes, text) => {
  for (const className of text.split(REGEX_SPACES)) {
    if (isPlainClass(className)) {
      classes.push(className)
    }
  }
}
// classNameに指定された式の中に存在する文字列から、classを収集する
const collectClasses = (node, classes) => {
  switch (node.type) {
    case 'Literal':
      if (typeof node.value === 'string') {
        pushClasses(classes, node.value)
      }

      break
    case 'TemplateLiteral':
      for (const quasi of node.quasis) {
        pushClasses(classes, quasi.value.cooked)
      }
      for (const expression of node.expressions) {
        collectClasses(expression, classes)
      }

      break
    case 'JSXExpressionContainer':
      collectClasses(node.expression, classes)

      break
    case 'ConditionalExpression':
      collectClasses(node.consequent, classes)
      collectClasses(node.alternate, classes)

      break
    case 'LogicalExpression':
      collectClasses(node.left, classes)
      collectClasses(node.right, classes)

      break
  }

  return classes
}

const findBgWhiteClass = (className) => REGEX_BG_WHITE_CLASS.test(className)
const findRoundedClass = (className) => REGEX_ROUNDED_CLASS.test(className)
const findShadowLayerClass = (className) => REGEX_SHADOW_LAYER_CLASS.test(className)

// 現在の記述と同等の見た目になるPanelの属性を組み立てる
const generatePanelAttributes = (tagName, roundedClass, shadowLayerClass) => {
  let attributes = ''

  if (tagName !== 'div') {
    attributes += ` as="${tagName}"`
  }
  // HINT: Panelのradiusのデフォルトは "m" (rounded-l)
  if (roundedClass.endsWith('-m')) {
    attributes += ' radius="s"'
  }
  // HINT: Panelのlayerのデフォルトは 1
  const layer = shadowLayerClass ? shadowLayerClass.match(REGEX_SHADOW_LAYER_CLASS)[2] : '0'

  if (layer !== '1') {
    attributes += ` layer={${layer}}`
  }

  return attributes
}

/**
 * @type {import('@typescript-eslint/utils').TSESLint.RuleModule<''>}
 */
module.exports = {
  meta: {
    type: 'suggestion',
    schema: SCHEMA,
  },
  create(context) {
    return {
      [SELECTOR_CLASS_NAME]: (node) => {
        if (!node.value) {
          return
        }

        const classes = collectClasses(node.value, [])
        const bgWhiteClass = classes.find(findBgWhiteClass)

        if (!bgWhiteClass) {
          return
        }

        const roundedClass = classes.find(findRoundedClass)

        if (!roundedClass) {
          return
        }

        const tagName = node.parent.name.name
        const shadowLayerClass = classes.find(findShadowLayerClass)

        context.report({
          node: node.parent,
          message: `${tagName}要素にPanelと同等のスタイル(${bgWhiteClass}, ${roundedClass})が指定されています。smarthr-ui/Panelコンポーネントを利用してください${DETAIL_LINK}
 - Panelは強制カラーモード・ハイコントラスト設定の場合に枠線を表示するなど、classの指定だけでは不足しやすい対応を含んでいます
 - 現在の記述の場合、<Panel${generatePanelAttributes(tagName, roundedClass, shadowLayerClass)}> に置き換えたうえで、${bgWhiteClass}・${roundedClass}${shadowLayerClass ? `・${shadowLayerClass}` : ''}をclassNameから削除してください
   - 余白(p-1 など)を指定している場合、Panelのpadding属性に置き換えられます(例: padding={1})
   - 枠線を常に表示している場合、枠線のclassはPanelのclassNameにそのまま指定してください`,
        })
      },
    }
  },
}
module.exports.schema = SCHEMA
