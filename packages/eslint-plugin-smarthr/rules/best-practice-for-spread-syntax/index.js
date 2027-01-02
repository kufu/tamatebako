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

// HINT: 属性ごとに、一緒に移動する範囲を求める。コメントの帰属を決められない場合は null を返す(自動修正をしない)
// - 前置きコメント: 属性の直前にあり、自分の行に単独で書かれているコメント。直後の属性に属する
// - 行末コメント: 属性の最後の行と同じ行の、属性(オブジェクトの場合は区切りのカンマ)より後ろにあり、行の終わりまで続くコメント。その属性に属する
// - 先頭の属性より前の行・最後の属性より後ろの行にあるコメントは、どの属性にも属さず、移動しない
// - それ以外の位置にコメントがある場合は、帰属を決められない
const getSlots = (sourceCode, attributes) => {
  const slots = []

  for (let i = 0; i < attributes.length; i++) {
    const node = attributes[i]
    const prevToken = sourceCode.getTokenBefore(node)
    const nextToken = sourceCode.getTokenAfter(node)
    const comma = nextToken.type === 'Punctuator' && nextToken.value === ',' ? nextToken : null
    const last = comma || node
    const prevSlot = slots[i - 1]
    let prevEndLine = prevToken.loc.end.line
    let leadStart = node.range[0]

    // HINT: 属性とカンマの間にあるコメント(例: a: 1 /* comment */,)
    if (comma && sourceCode.getCommentsAfter(node).length > 0) {
      return null
    }

    for (const c of sourceCode.getCommentsBefore(node)) {
      if (c.loc.end.line >= node.loc.start.line) {
        // HINT: 属性と同じ行の、属性より前にあるコメント(例: /* comment */ a: 1)
        return null
      } else if (c.loc.start.line > prevEndLine) {
        if (leadStart === node.range[0]) {
          leadStart = c.range[0]
        }
      } else if (c.loc.start.line !== prevToken.loc.end.line) {
        return null
      } else if (prevSlot) {
        // HINT: 直前の属性の行末コメント。カンマが属性と別の行にある場合は、帰属を決められない
        if (prevToken.loc.end.line !== prevSlot.node.loc.end.line) {
          return null
        }

        prevSlot.trailEnd = c.range[1]
      }

      prevEndLine = c.loc.end.line
    }

    const slot = {
      node,
      leadStart,
      // HINT: 行末コメントを置く位置。行末コメントは trailStart から trailEnd まで(無い場合は、同じ値)
      trailStart: last.range[1],
      trailEnd: last.range[1],
      // HINT: 前置きコメントを持つ属性を置けるのは、行の先頭にある位置だけ
      isLineStart: leadStart !== node.range[0] || sourceCode.getTokenBefore(node, { includeComments: true }).loc.end.line < node.loc.start.line,
      // HINT: 行末コメントを持つ属性を置けるのは、行の終わりにある位置だけ(行コメントの後ろに、ほかの内容が続かないようにする)
      isLineEnd: sourceCode.getTokenAfter(last).loc.start.line > last.loc.end.line,
    }

    if (i === attributes.length - 1) {
      const closingToken = sourceCode.getTokenAfter(last)

      for (const c of sourceCode.getCommentsAfter(last)) {
        if (c.loc.start.line !== node.loc.end.line) {
          break
        } else if (c.loc.end.line >= closingToken.loc.start.line) {
          // HINT: 最後の属性と同じ行にあり、後ろに閉じる記号が続くコメント(例: { ...a /* comment */ })
          return null
        }

        slot.trailEnd = c.range[1]
      }
    }

    slots.push(slot)
  }

  return slots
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
    // 属性の間の改行・末尾のカンマを失うため、属性の位置はそのままに、属性の内容だけを入れ替える。
    // 属性に属するコメント(getSlotsを参照)は、属性と一緒に移動する
    const generateFixAction = (type, attributesKey) => (fixer, node, insertIndex) => {
      const sourceCode = context.sourceCode
      const attributes = node.parent[attributesKey]
      const slots = getSlots(sourceCode, attributes)

      if (!slots) {
        return null
      }

      const text = sourceCode.text
      const sorted = sortAttributes(node, type, attributesKey, insertIndex)
      let start = -1
      let end = -1
      let replaced = ''

      const replace = (rangeStart, rangeEnd, newText) => {
        if (text.slice(rangeStart, rangeEnd) !== newText) {
          if (start === -1) {
            start = end = rangeStart
          }

          replaced = `${replaced}${text.slice(end, rangeStart)}${newText}`
          end = rangeEnd
        }
      }

      for (let i = 0; i < slots.length; i++) {
        const to = slots[i]
        const from = slots[attributes.indexOf(sorted[i])]
        const hasLead = from.leadStart !== from.node.range[0]
        const hasTrail = from.trailStart !== from.trailEnd

        // HINT: コメントを持つ属性を、行の先頭・終わりでない位置に移動することになる場合は、自動修正をしない
        if (from !== to && ((hasLead && !to.isLineStart) || (hasTrail && !to.isLineEnd))) {
          return null
        }

        // HINT: spread attributesは、直前の属性との間に空白が無くても書ける(例: <Foo a b{...rest} />)。
        // 空白の無い位置に、入れ替えで通常の属性が来ると、直前の属性とつながって別の属性になる(a b → ab)ため、空白を補う。
        // オブジェクトのプロパティは必ずカンマで区切られ、直前のプロパティと隣り合うことが無いため、空白を補うことは無い
        const separator = i > 0 && attributes[i - 1].range[1] === to.node.range[0] ? ' ' : ''

        replace(to.leadStart, to.node.range[1], `${separator}${text.slice(from.leadStart, from.node.range[1])}`)
        replace(to.trailStart, to.trailEnd, text.slice(from.trailStart, from.trailEnd))
      }

      return start === -1 ? null : fixer.replaceTextRange([start, end], replaced)
    }

    generateAction('JSXSpreadAttribute', 'attributes', fix && generateFixAction('JSXSpreadAttribute', 'attributes'))
    generateAction('SpreadElement', 'properties', fix && generateFixAction('SpreadElement', 'properties'))

    return result
  },
}
module.exports.schema = SCHEMA
