const SCHEMA = [
  {
    type: 'object',
    properties: {
      fix: { type: 'boolean', default: false },
      checkType: { type: 'string', enum: ['always', 'only-jsx', 'only-object'], default: 'always' },
    },
    additionalProperties: false,
  }
]

const CHECK_REGEX = {
  JSXSpreadAttribute: /^(always|only-jsx)$/,
  SpreadElement: /^(always|only-object)$/,
}

// HINT: -1: 見つからなかった >= 0: 見つかった
const getInsertIndex = (node, type, attributesKey) => {
  const attributes = node.parent[attributesKey]

  // HINT: 関数のspread elementの場合などは除外したいので属性がない場合に対応
  if (attributes) {
    for (let i = 0; i < attributes.length; i++) {
      const a = attributes[i]

      if (a === node) {
        return -1
      } else if (a.type !== type) {
        return i
      }
    }
  }

  return -1
}

/**
 * @type {import('@typescript-eslint/utils').TSESLint.RuleModule<''>}
 */
module.exports = {
  meta: {
    type: 'problem',
    fixable: 'code',
    schema: SCHEMA,
  },
  create(context) {
    const option = context.options[0] || {}
    const fix = option.fix
    const checkType = option.checkType || 'always'
    const result = {}

    const generateAction = (type, attributesKey, fixAction) => {
      if (CHECK_REGEX[type].test(checkType)) {
        result[type] = (node) => {
          const insertIndex = getInsertIndex(node, type, attributesKey)

          if (insertIndex !== -1) {
            const code = context.sourceCode.getText(node)

            context.report({
              node,
              message: `"${code}" は意図しない上書きを防ぐため、spread syntaxでない属性より先に記述してください
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/best-practice-for-spread-syntax`,
              fix: fixAction ? (fixer) => fixAction(fixer, node, insertIndex) : null
            });
          }
        }
      }
    }

    // HINT: 対象のspread syntaxを、spread syntaxでない最初の属性の位置に移動した並びを返す
    const sortAttributes = (node, type, attributesKey, insertIndex) => {
      const normals = []
      const spreads = []

      node.parent[attributesKey].forEach((a, i) => {
        if (a !== node) {
          if (insertIndex === i) {
            spreads.push(node)
          }

          (a.type === type ? spreads : normals).push(a)
        }
      })

      return spreads.concat(normals)
    }

    // HINT: 開始タグ・オブジェクトの全体を組み立て直すと、タグ名(Foo.Bar、svg:pathなど)・型引数や、
    // 属性の間の改行・コメント・末尾のカンマを失うため、属性の位置はそのままに、属性の内容だけを入れ替える
    const generateFixAction = (type, attributesKey) => (fixer, node, insertIndex) => {
      const attributes = node.parent[attributesKey]
      const fixes = []

      sortAttributes(node, type, attributesKey, insertIndex).forEach((a, i) => {
        // HINT: spread attributesは、直前の属性との間に空白が無くても書ける(例: <Foo a b{...rest} />)。
        // 空白の無い位置に、入れ替えで通常の属性が来ると、直前の属性とつながって別の属性になる(a b → ab)ため、空白を補う。
        // オブジェクトのプロパティは必ずカンマで区切られ、直前のプロパティと隣り合うことが無いため、空白を補うことは無い
        const separator = i > 0 && attributes[i - 1].range[1] === attributes[i].range[0] ? ' ' : ''

        if (separator || a !== attributes[i]) {
          fixes.push(fixer.replaceText(attributes[i], `${separator}${context.sourceCode.getText(a)}`))
        }
      })

      return fixes
    }

    generateAction('JSXSpreadAttribute', 'attributes', fix && generateFixAction('JSXSpreadAttribute', 'attributes'))
    generateAction('SpreadElement', 'properties', fix && generateFixAction('SpreadElement', 'properties'))

    return result
  },
}
module.exports.schema = SCHEMA
