const PARENT_DIR_REGEX = /^(.+)\/.+?$/
const getParentDir = (filename) => filename.match(PARENT_DIR_REGEX)?.[1] || ''

// HINT: esqueryの正規表現リテラル(/.../)は、エスケープの有無に関わらず "/" を含められないため \x2F に置き換える
const SLASH_REGEX = /\\[\s\S]|\//g
const replaceSlash = (matched) => (matched === '/' || matched === '\\/' ? '\\x2F' : matched)

/**
 * オプションで受け取った正規表現(文字列)の配列を、esqueryのセレクタ内の正規表現に埋め込める形式へ変換する
 * - 各要素は非キャプチャグループで囲むため、要素内の "|" "^" "$" が他の要素・既定の正規表現に影響しない
 * - 正規表現として不正な要素は、セレクタ全体が壊れる前にオプション名付きのエラーにする
 * @param {string} optionName エラーメッセージに表示するオプション名
 * @param {string[] | undefined} patterns 正規表現(文字列)の配列
 * @returns {string} "(?:a)|(?:b)" 形式の文字列。patternsが空の場合は空文字列
 */
const generateSelectorRegexSource = (optionName, patterns) => {
  if (!patterns?.length) {
    return ''
  }

  return patterns
    .map((pattern) => {
      try {
        new RegExp(pattern)
      } catch (e) {
        throw new Error(`${optionName} に正規表現として不正な値が指定されています: ${JSON.stringify(pattern)} (${e.message})`)
      }

      return `(?:${pattern.replace(SLASH_REGEX, replaceSlash)})`
    })
    .join('|')
}

// 正規表現(文字列)の配列を受け取るオプションのschema
// HINT: 空文字列はすべての名称に一致する正規表現になってしまうため許容しない
const REGEX_ARRAY_OPTION_SCHEMA = { type: 'array', items: { type: 'string', minLength: 1 } }

/**
 * 既定のオプションを埋め込んだルールを生成する
 * - ルールのオプションは後から指定されたもので丸ごと置き換わるため、設定を共有する側(config)で指定したオプションは、
 *   利用側が同じルールのオプションを指定すると失われてしまう
 * - この関数で生成したルールは、利用側が指定したオプションと既定のオプションをキー単位でマージする(利用側の指定を優先)
 * @param {import('eslint').Rule.RuleModule} rule 元になるルール
 * @param {Record<string, unknown>} defaultOptions 既定のオプション(ルールの1つ目のオプションに対応するオブジェクト)
 * @returns {import('eslint').Rule.RuleModule}
 */
const withDefaultOptions = (rule, defaultOptions) => ({
  ...rule,
  create: (context) =>
    rule.create(Object.create(context, { options: { value: [{ ...defaultOptions, ...context.options[0] }], enumerable: true } })),
})

module.exports = { getParentDir, generateSelectorRegexSource, REGEX_ARRAY_OPTION_SCHEMA, withDefaultOptions }
