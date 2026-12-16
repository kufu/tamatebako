const SCHEMA = []

// HINT: classのprefix(shr-など)は変わる可能性があるため、末尾が一致するかどうかで判定する
const REGEX_BG_WHITE_CLASS = /(^|[-!])bg-white$/
const REGEX_ROUNDED_CLASS = /(^|[-!])rounded-(m|l)$/
const REGEX_SHADOW_LAYER_CLASS = /(^|[-!])shadow-layer-([0-4])$/
// HINT: Panelのpadding属性で指定できる値のみ対象にする。それ以外の値(p-5、p-[10px] など)はclassNameに残してもらう
// scroll-p-1 などのscroll-paddingは余白ではないため対象外
const REGEX_PADDING_CLASS = /(?<!scroll)(^|[-!])p(x|y)?-(0|0\.25|0\.5|0\.75|1|1\.25|1\.5|2|2\.5|3|3\.5|4|8)$/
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
// classNameに指定された式から、常に適用されるclassを収集する
// HINT: テンプレートリテラルの式(${})、三項演算子・論理演算子の中のclassは条件によって適用されない場合があるため対象外
// 同時に適用されない組み合わせを検知したり、条件の片方にしか合わない置き換え先を案内してしまうことを防ぐ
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

      break
    case 'JSXExpressionContainer':
      collectClasses(node.expression, classes)

      break
  }

  return classes
}

// 現在の記述と同等の見た目になるPanelの属性を組み立てる
const getPaddingValue = (paddingClass) => paddingClass?.match(REGEX_PADDING_CLASS)[3]
const generatePanelAttributes = (tagName, roundedClass, shadowLayerClass, paddingClasses) => {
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
  // HINT: px-N・py-Nは、同じ方向のp-Nより優先して適用される
  const all = getPaddingValue(paddingClasses.all)
  const block = getPaddingValue(paddingClasses.y) ?? all
  const inline = getPaddingValue(paddingClasses.x) ?? all

  if (block !== undefined && block === inline) {
    attributes += ` padding={${block}}`
  } else if (block !== undefined || inline !== undefined) {
    attributes += ` padding={{ ${[block !== undefined && `block: ${block}`, inline !== undefined && `inline: ${inline}`].filter(Boolean).join(', ')} }}`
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

        let bgWhiteClass
        let roundedClass
        let shadowLayerClass
        // p-N(all)、px-N(x)、py-N(y)
        const paddingClasses = {}

        for (const klass of collectClasses(node.value, [])) {
          bgWhiteClass = bgWhiteClass || (REGEX_BG_WHITE_CLASS.test(klass) ? klass : undefined)
          roundedClass = roundedClass || (REGEX_ROUNDED_CLASS.test(klass) ? klass : undefined)
          shadowLayerClass = shadowLayerClass || (REGEX_SHADOW_LAYER_CLASS.test(klass) ? klass : undefined)

          const padding = klass.match(REGEX_PADDING_CLASS)

          if (padding) {
            paddingClasses[padding[2] || 'all'] ||= klass
          }
        }

        if (!bgWhiteClass || !roundedClass) {
          return
        }

        const tagName = node.parent.name.name
        const replacedClasses = [bgWhiteClass, roundedClass, shadowLayerClass, paddingClasses.all, paddingClasses.x, paddingClasses.y]
          .filter(Boolean)
          .join('・')

        context.report({
          node: node.parent,
          message: `${tagName}要素にPanelと同等のスタイル(${bgWhiteClass}, ${roundedClass})が指定されています。smarthr-ui/Panelコンポーネントを利用してください${DETAIL_LINK}
 - Panelは強制カラーモード・ハイコントラスト設定の場合に枠線を表示するなど、classの指定だけでは不足しやすい対応を含んでいます
 - 現在の記述の場合、<Panel${generatePanelAttributes(tagName, roundedClass, shadowLayerClass, paddingClasses)}> に置き換えたうえで、${replacedClasses}をclassNameから削除してください
   - 枠線を常に表示している場合、枠線のclassはPanelのclassNameにそのまま指定してください`,
        })
      },
    }
  },
}
module.exports.schema = SCHEMA
