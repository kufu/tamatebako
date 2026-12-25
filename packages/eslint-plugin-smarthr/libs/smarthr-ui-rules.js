const fs = require('fs')
const path = require('path')
const { createRequire } = require('module')

const PACKAGE_NAME = 'smarthr-ui'
const ENTRY = `${PACKAGE_NAME}/eslint`

// smarthr-ui が公開しているルールのうち、本パッケージのルールとして登録するもの
// HINT: ルールの実体は smarthr-ui が持ち、本パッケージには同梱しない(smarthr-ui の変更とルールの変更を同時にリリースするため)
// - 本パッケージが smarthr-ui について知っているのは、入口(smarthr-ui/eslint)とこのルール名の一覧のみにする
// - FIXME: この一覧も、smarthr-ui が公開する情報から取得する形に置き換える予定。smarthr-ui の知識をこれ以上増やさないこと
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

// smarthr-ui が ESLint のルールを公開し始めたバージョン(エラーメッセージでの案内にのみ使う)
const MINIMUM_VERSION = '105.3.0'
const README_URL = 'https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr#smarthr-ui-が公開するルールについて'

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

// 指定したディレクトリから祖先へ辿り、最初に見つかった「依存として利用している smarthr-ui」の package.json を返す
// - smarthr-ui 自身(自己参照)に行き当たった場合や、見つからない場合は null
const findSmarthrUiDependency = (dir) => {
  if (isSmarthrUiPackage(dir)) {
    return null
  }

  const packageJson = readPackageJson(path.join(dir, 'node_modules', PACKAGE_NAME))

  if (packageJson) {
    return packageJson
  }

  const parent = path.dirname(dir)

  return parent === dir ? null : findSmarthrUiDependency(parent)
}

// 見つけた smarthr-ui(packageDir)が公開しているルールを読み込む。公開していない場合は null
const loadRules = (dir, packageDir) => {
  const requireFromDir = createRequire(path.join(dir, 'noop.js'))
  let entry

  try {
    entry = requireFromDir.resolve(ENTRY)
  } catch (e) {
    // ルールを公開していないバージョンの smarthr-ui の場合は、ルールを登録しない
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
// HINT: ESLintは、ルールに登録されている meta.messages から本文を引く。meta と実装は別々に解決するため、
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

// 登録するルールの meta を生成する
// HINT: meta はルールごとに1つしか持てず、lint対象のファイルごとに切り替えられない
// - 実行ディレクトリ(cwd)から見つかる smarthr-ui のルールが持つ meta を使う
// - ワークスペースごとに異なるバージョンの smarthr-ui を使うモノレポでは、meta と実装(create)のバージョンが食い違いうる。
//   fixable・hasSuggestions を宣言していないルールが修正・提案を報告すると ESLint が例外を投げるため、
//   食い違ってもlintが失敗しないよう、常に宣言しておく(宣言だけして報告しないことは問題にならない)
const generateMeta = (meta = {}) => ({
  ...meta,
  fixable: meta.fixable || 'code',
  hasSuggestions: true,
})

/**
 * smarthr-ui が公開しているルールを、本パッケージのルールとして登録できる形で返す
 * - 登録するのは、実行ディレクトリ(cwd)から見つかる smarthr-ui が公開しているルールのみ
 *   - smarthr-ui が見つからない、該当のルールを持たない場合は登録しない(ルール自体が存在しなくなる)
 *   - smarthr-ui を利用しているのにルールを公開していない(古いバージョン)場合は、エラーにする
 * - 実装(create): lint対象のファイルが利用している smarthr-ui のルールを使う
 *   - そのファイルが利用している smarthr-ui が該当のルールを公開していない場合は、何も検知しない
 * - meta(オプションのschemaなど): 実行ディレクトリ(cwd)から見つかる smarthr-ui のルールのものを使う
 *   - エラーメッセージ(meta.messages)は、実装と同じ smarthr-ui のルールが持つものを使う
 *
 * HINT: 登録するルールが実行ディレクトリで決まるため、以下の点に注意する(利用側への案内はREADMEに記載している)
 * - 古い smarthr-ui を利用しているプロジェクトで、対象のルールによるチェックが気づかないまま行われなくなることを防ぐため、
 *   実行ディレクトリの smarthr-ui がルールを公開していない場合はエラーにする
 *   - smarthr-ui を利用していないプロジェクトは対象外(対象のルールが存在しないだけで、ほかのルールは利用できる)
 *   - FIXME: 利用側の smarthr-ui の更新が進んだ段階で、peerDependencies の smarthr-ui とあわせて、このエラーを削除する予定
 * - smarthr-ui が見つからないディレクトリから実行すると、エラーにならずに対象のルールが存在しなくなる
 *   (モノレポのルートから実行する場合、エディタの拡張機能がリポジトリのルートを作業ディレクトリにしている場合など)
 * - 存在しないルールを利用側の設定や eslint-disable コメントが参照していると、lintがエラーになる
 * - ルールを常に登録して何も検知しない形にしないのは、ルール名の一覧を smarthr-ui が公開する情報から取得する形に
 *   置き換える予定のため(その場合、smarthr-ui が見つからなければルール名自体が分からない)
 * @param {string[]} names 登録するルール名
 * @returns {Record<string, import('eslint').Rule.RuleModule>}
 */
const generateSmarthrUiRules = (names = SMARTHR_UI_RULE_NAMES) => {
  const result = {}
  const cwdSmarthrUiRules = findSmarthrUiRules(process.cwd())

  if (!cwdSmarthrUiRules) {
    const dependency = findSmarthrUiDependency(process.cwd())

    if (dependency) {
      throw new Error(
        `eslint-plugin-smarthr: 利用している smarthr-ui(${dependency.version}) が ESLint のルールを公開していないため、実行できません。
 - smarthr-ui のコンポーネントを前提にしているルールは、smarthr-ui が公開しているものを利用します
 - smarthr-ui を ${MINIMUM_VERSION} 以上に更新してください
 - smarthr-ui を更新できない場合は、eslint-plugin-smarthr 6.x(および、それに依存しているバージョンの eslint-config-smarthr / oxlint-config-smarthr)を利用してください
 - 詳細: ${README_URL}`,
      )
    }

    return result
  }

  for (const name of names) {
    const cwdRule = cwdSmarthrUiRules[name]

    if (!cwdRule) {
      continue
    }

    result[name] = {
      meta: generateMeta(cwdRule.meta),
      create: (context) => {
        const rule = findSmarthrUiRules(path.dirname(path.resolve(context.filename)))?.[name]

        return rule ? rule.create(withRuleMessages(context, rule.meta?.messages)) : {}
      },
    }
  }

  return result
}

module.exports = { SMARTHR_UI_RULE_NAMES, generateSmarthrUiRules, findSmarthrUiVersion }
