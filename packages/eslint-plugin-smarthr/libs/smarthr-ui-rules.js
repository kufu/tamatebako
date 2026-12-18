const fs = require('fs')
const path = require('path')
const { createRequire } = require('module')

const PACKAGE_NAME = 'smarthr-ui'
const ENTRY = `${PACKAGE_NAME}/eslint`

// smarthr-ui のコンポーネント名・属性・デフォルト値などを前提にしているルール
// HINT: ここに挙げたルールは、lint対象のファイルが利用している smarthr-ui が同名のルールを公開していれば、そちらを実体として使う
// - smarthr-ui の変更とルールの変更を同時にリリースできるようにするための仕組み
// - 対象外のルールは smarthr-ui 側から差し替えられない
const SMARTHR_UI_RULE_NAMES = [
  'a11y-clickable-element-has-text',
  'a11y-form-control-in-form',
  'a11y-heading-in-sectioning-content',
  'a11y-help-link-with-support-href',
  'a11y-input-has-name-attribute',
  'a11y-input-in-form-control',
  'a11y-prohibit-checkbox-or-radio-in-table-cell',
  'a11y-prohibit-input-placeholder',
  'a11y-prohibit-sectioning-content-in-form',
  'a11y-prohibit-useless-sectioning-fragment',
  'a11y-scroller-has-tabindex',
  'a11y-trigger-has-button',
  'autofixer-smarthr-ui-migration',
  'best-practice-for-button-element',
  'best-practice-for-consecutive-definition-list',
  'best-practice-for-default-props',
  'best-practice-for-interactive-element',
  'best-practice-for-layouts',
  'best-practice-for-object-props',
  'best-practice-for-remote-trigger-dialog',
  'best-practice-for-response-message',
  'best-practice-for-text-component',
  'component-name',
  'design-system-guideline-bulk-action-row-button',
  'design-system-guideline-prefer-panel',
  'design-system-guideline-prohibit-dialog-button-icon',
  'design-system-guideline-prohibit-disabled-while-pending',
  'design-system-guideline-prohibit-double-icons',
  'design-system-guideline-prohibit-information-panel-in-white-bg',
  'design-system-guideline-prohibit-input-affix-interactive-element',
  'design-system-guideline-table-in-panel',
  'require-safe-browser-translation',
]

// ディレクトリごとの解決結果(smarthr-ui が公開しているルール、公開していなければ null)
const cache = new Map()

const readPackageJson = (dir) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
  } catch {
    return null
  }
}

const isSmarthrUiPackage = (dir) => readPackageJson(dir)?.name === PACKAGE_NAME

/**
 * 指定したディレクトリから祖先へ辿り、最初に見つかった smarthr-ui のバージョンを返す
 * - 見つからない場合は null
 * @param {string} dir
 * @returns {string | null}
 */
const findSmarthrUiVersion = (dir) => {
  const packageJson = isSmarthrUiPackage(dir) ? readPackageJson(dir) : readPackageJson(path.join(dir, 'node_modules', PACKAGE_NAME))

  if (packageJson) {
    return packageJson.version || null
  }

  const parent = path.dirname(dir)

  return parent === dir ? null : findSmarthrUiVersion(parent)
}

// 見つけた smarthr-ui(packageDir)が公開しているルールを読み込む。公開していない場合は null
const loadRules = (dir, packageDir) => {
  const requireFromDir = createRequire(path.join(dir, 'noop.js'))
  let entry

  try {
    entry = requireFromDir.resolve(ENTRY)
  } catch (e) {
    // ルールを公開していないバージョンの smarthr-ui の場合は、同梱しているルールを使う
    if (e.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED' || e.code === 'MODULE_NOT_FOUND') {
      return null
    }

    throw e
  }

  // HINT: 見つけた smarthr-ui が exports もルールも持たない(古い)場合、Node.jsは祖先の node_modules や NODE_PATH まで
  // 探しに行き、別のバージョンの smarthr-ui のルールを解決してしまう。見つけた smarthr-ui の外に解決された場合は使わない
  if (!entry.startsWith(`${fs.realpathSync(packageDir)}${path.sep}`)) {
    return null
  }

  // HINT: 公開されているルールの読み込み自体に失敗した場合は、原因に気づけるようそのままエラーにする
  return requireFromDir(entry).rules || null
}

// lint対象のファイルがあるディレクトリから祖先へ辿り、最初に見つかった smarthr-ui のルールを返す
// HINT: Node.jsの解決にすべてを任せず、祖先の node_modules/smarthr-ui と smarthr-ui 自身(自己参照)のみを対象にする
// - pnpm経由で実行すると NODE_PATH に .pnpm/node_modules が設定されるため、
//   そのまま解決すると、依存していない別のワークスペースの smarthr-ui を参照してしまう
const findSmarthrUiRules = (dir) => {
  if (cache.has(dir)) {
    return cache.get(dir)
  }

  let result = null

  const dependencyDir = path.join(dir, 'node_modules', PACKAGE_NAME)

  if (isSmarthrUiPackage(dir)) {
    result = loadRules(dir, dir)
  } else if (fs.existsSync(path.join(dependencyDir, 'package.json'))) {
    result = loadRules(dir, dependencyDir)
  } else {
    const parent = path.dirname(dir)

    if (parent !== dir) {
      result = findSmarthrUiRules(parent)
    }
  }

  cache.set(dir, result)

  return result
}

// messageId での報告を、実行する実装(ルール)自身が持つメッセージ本文での報告に置き換える
// HINT: ESLintは、ルールに登録されている meta.messages から本文を引く。取り込み対象のルールは meta と実装を別々に解決するため、
// 実装が使う messageId が登録されている meta.messages に無かったり(例外になる)、別の本文だったりすることがある
const replaceMessageId = (target, messages, key) => {
  if (!target || typeof target.messageId !== 'string' || typeof messages[target.messageId] !== 'string') {
    return target
  }

  const { messageId, ...rest } = target

  return { ...rest, [key]: messages[messageId] }
}

const replaceMessageIds = (descriptor, messages) => {
  const replaced = replaceMessageId(descriptor, messages, 'message')

  // 提案(suggest)が持つ messageId も、同様に本文(desc)へ置き換える
  return Array.isArray(replaced?.suggest)
    ? { ...replaced, suggest: replaced.suggest.map((suggestion) => replaceMessageId(suggestion, messages, 'desc')) }
    : replaced
}

const withRuleMessages = (context, messages) =>
  messages
    ? Object.create(context, {
        report: { value: (descriptor, ...rest) => context.report(replaceMessageIds(descriptor, messages), ...rest) },
      })
    : context

// 取り込み対象のルールの meta を生成する
// HINT: meta はルールごとに1つしか持てず、lint対象のファイルごとに切り替えられない
// - 実行ディレクトリ(cwd)から見つかる smarthr-ui のルールが持つ meta を使う(見つからなければ同梱しているルールの meta)
// - ワークスペースごとに異なるバージョンの smarthr-ui を使うモノレポでは、meta と実装(create)のバージョンが食い違いうる。
//   fixable・hasSuggestions を宣言していないルールが修正・提案を報告すると ESLint が例外を投げるため、
//   食い違ってもlintが失敗しないよう、常に宣言しておく(宣言だけして報告しないことは問題にならない)
const generateMeta = (meta = {}) => ({
  ...meta,
  fixable: meta.fixable || 'code',
  hasSuggestions: true,
})

/**
 * smarthr-ui に依存するルールを、smarthr-ui が公開しているルールへ委譲する形に置き換える
 * - 実装(create): lint対象のファイルが利用している smarthr-ui のルールを使う
 * - meta(オプションのschemaなど): 実行ディレクトリ(cwd)から見つかる smarthr-ui のルールのものを使う
 *   - エラーメッセージ(meta.messages)は、実装と同じ smarthr-ui のルールが持つものを使う
 * - smarthr-ui がルールを公開していない、もしくは該当のルールを持たない場合は、同梱しているルールをそのまま使う
 * - ルール名は本パッケージのものを使う(対象は SMARTHR_UI_RULE_NAMES)
 * @param {Record<string, import('eslint').Rule.RuleModule>} rules 同梱しているルール
 * @returns {Record<string, import('eslint').Rule.RuleModule>}
 */
const delegateSmarthrUiRules = (rules) => {
  const result = { ...rules }
  const cwdSmarthrUiRules = findSmarthrUiRules(process.cwd())

  for (const name of SMARTHR_UI_RULE_NAMES) {
    const rule = rules[name]

    if (!rule) {
      continue
    }

    const cwdMeta = cwdSmarthrUiRules?.[name]?.meta

    result[name] = {
      ...rule,
      meta: generateMeta(cwdMeta || rule.meta),
      create: (context) => {
        const smarthrUiRule = findSmarthrUiRules(path.dirname(path.resolve(context.filename)))?.[name]

        if (smarthrUiRule) {
          return smarthrUiRule.create(withRuleMessages(context, smarthrUiRule.meta?.messages))
        }

        // HINT: meta を smarthr-ui のものに差し替えている場合、同梱しているルールが使う messageId も自身の本文に置き換える
        return rule.create(cwdMeta ? withRuleMessages(context, rule.meta?.messages) : context)
      },
    }
  }

  return result
}

module.exports = { SMARTHR_UI_RULE_NAMES, delegateSmarthrUiRules, findSmarthrUiVersion }
