const { execFileSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const { SMARTHR_UI_RULE_NAMES, findSmarthrUiVersion } = require('../libs/smarthr-ui-rules')

const PLUGIN_DIR = path.join(__dirname, '..')
const TARGET_RULE = 'a11y-input-has-name-attribute'
// 本パッケージが持つルール(smarthr-ui から取り込む対象ではない)
const OWN_RULE = 'best-practice-for-date'
// HINT: 読み込み時に tsconfig.json の compilerOptions.paths を要求するルールがあるため、実行ディレクトリに用意する
const TSCONFIG = JSON.stringify({ compilerOptions: { paths: { '@/*': ['./src/*'] } } })

// HINT: 登録するルールと meta は実行ディレクトリ(cwd)から解決するため、cwd を変えた別プロセスで確認する
// - jest内のrequireはjest独自の解決を行うため、実際のNode.jsの解決(package.jsonのexports、自己参照、NODE_PATH)を確認する目的もある
const RUNNER = `
const [pluginDir, filename, ruleName, code, optionsJson] = process.argv.slice(1)
// HINT: 実行ディレクトリからは eslint を解決できないため、プラグインのディレクトリから解決する
const { Linter } = require(require.resolve('eslint', { paths: [pluginDir] }))
const result = {}

try {
  const plugin = require(pluginDir)
  const rule = plugin.rules[ruleName]

  result.registered = !!rule

  if (rule) {
    const config = [
      {
        files: ['**/*.jsx'],
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { smarthr: plugin },
        rules: { ['smarthr/' + ruleName]: ['error', ...JSON.parse(optionsJson)] },
      },
    ]
    const linter = new Linter({ cwd: process.cwd() })

    result.fixable = rule.meta.fixable
    result.hasSuggestions = rule.meta.hasSuggestions
    result.schema = rule.meta.schema
    result.messages = linter.verify(code, config, { filename }).map((m) => ({
      message: m.message.split('\\n')[0],
      suggestions: (m.suggestions || []).map((s) => s.desc),
    }))
    result.output = linter.verifyAndFix(code, config, { filename }).output
  }
} catch (e) {
  result.error = e.message
}

console.log(JSON.stringify(result))
`

const writeFile = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

// smarthr-ui/eslint として公開されるルール。どのsmarthr-uiのルールが使われたかをメッセージで判別する
const generateEntry = (label, ruleNames) => `
const generateRule = () => ({
  meta: { type: 'problem', schema: [] },
  create: (context) => ({ JSXOpeningElement: (node) => context.report({ node, message: '${label}' }) }),
})
module.exports = { rules: Object.fromEntries(${JSON.stringify(ruleNames)}.map((name) => [name, generateRule()])) }
`

// messageId で報告するルール
const generateMessageIdEntry = () => `
module.exports = {
  rules: {
    '${TARGET_RULE}': {
      meta: { type: 'problem', schema: [], messages: { added: '{{name}} のメッセージ' } },
      create: (context) => ({
        JSXOpeningElement: (node) => context.report({ node, messageId: 'added', data: { name: 'smarthr-ui' } }),
      }),
    },
  },
}
`

const writeSmarthrUi = (dir, { label, ruleNames = [TARGET_RULE], entry, version, legacy }) => {
  writeFile(
    path.join(dir, 'package.json'),
    JSON.stringify({
      name: 'smarthr-ui',
      version,
      type: 'module',
      // HINT: exports を持たない古い smarthr-ui は、legacy で再現する
      ...(legacy ? { main: './index.js' } : { exports: { '.': './index.js', ...(label ? { './eslint': './eslint/index.cjs' } : {}) } }),
    }),
  )
  writeFile(path.join(dir, 'index.js'), 'export {}')

  if (label) {
    writeFile(path.join(dir, 'eslint/index.cjs'), entry || generateEntry(label, ruleNames))
  }
}

// オプション(added)と自動修正を持つルール
const META_ENTRY = `
module.exports = {
rules: {
  '${TARGET_RULE}': {
    meta: {
      type: 'problem',
      fixable: 'code',
      schema: [{ type: 'object', properties: { added: { type: 'boolean' } }, additionalProperties: false }],
    },
    create: (context) => ({
      JSXOpeningElement: (node) => {
        // HINT: 修正後に再度報告しないよう、属性が無い場合だけ報告する
        if (context.options[0]?.added && node.attributes.length === 0) {
          context.report({ node, message: 'added', fix: (fixer) => fixer.insertTextAfter(node.name, ' name="fixed"') })
        }
      },
    }),
  },
},
}
`
// 自動修正・提案を持たず、ほかの smarthr-ui/eslint のルールとは異なる messageId だけを持つルール
const OTHER_MESSAGES_ENTRY = `
const generateRule = () => ({
meta: { type: 'problem', schema: [], messages: { other: 'other message' } },
create: () => ({}),
})
module.exports = { rules: { '${TARGET_RULE}': generateRule() } }
`
// messageId を持つ提案を報告するルール
const SUGGEST_ENTRY = `
module.exports = {
rules: {
  '${TARGET_RULE}': {
    meta: {
      type: 'problem',
      schema: [],
      hasSuggestions: true,
      messages: { report: '{{name}} のメッセージ', suggestion: '{{name}} の提案' },
    },
    create: (context) => ({
      JSXOpeningElement: (node) =>
        context.report({
          node,
          messageId: 'report',
          data: { name: 'smarthr-ui' },
          suggest: [
            { messageId: 'suggestion', data: { name: 'smarthr-ui' }, fix: (fixer) => fixer.insertTextAfter(node.name, ' name="x"') },
          ],
        }),
    }),
  },
},
}
`

const ADDED_OPTION = [{ added: true }]

describe('generateSmarthrUiRules', () => {
  let root
  const run = (cwd, file, { ruleName = TARGET_RULE, code = '<DropZone />', options = [] } = {}) =>
    JSON.parse(
      execFileSync(process.execPath, ['-e', RUNNER, PLUGIN_DIR, path.join(root, file), ruleName, code, JSON.stringify(options)], {
        cwd: path.join(root, cwd),
        env: { ...process.env, NODE_PATH: path.join(root, 'hoisted/node_modules') },
        encoding: 'utf8',
      }),
    )
  const messages = (result) => result.messages.map((m) => m.message)

  beforeAll(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'eslint-plugin-smarthr-')))

    for (const dir of ['provided', 'old', 'none', 'monorepo', 'monorepo/apps/b', 'monorepo/apps/legacy', 'self', 'self-without-rules', 'message-id', 'broken', 'missing-dependency', 'not-exported-dependency', 'app', 'mixed']) {
      writeFile(path.join(root, dir, 'tsconfig.json'), TSCONFIG)
    }

    // ルールを公開している smarthr-ui を利用している
    writeSmarthrUi(path.join(root, 'provided/node_modules/smarthr-ui'), {
      version: '1.2.3',
      label: 'provided',
      ruleNames: [TARGET_RULE, OWN_RULE, 'unknown-rule'],
    })
    // ルールを公開していない(古い) smarthr-ui を利用している
    writeSmarthrUi(path.join(root, 'old/node_modules/smarthr-ui'), { version: '0.9.0' })
    // smarthr-ui を利用していない
    writeFile(path.join(root, 'none/package.json'), '{}')
    // NODE_PATH からのみ参照できる smarthr-ui(pnpmの .pnpm/node_modules に相当)
    writeSmarthrUi(path.join(root, 'hoisted/node_modules/smarthr-ui'), { label: 'hoisted' })
    // ワークスペースごとに異なる smarthr-ui を利用している
    writeSmarthrUi(path.join(root, 'monorepo/node_modules/smarthr-ui'), { label: 'monorepo-root' })
    writeSmarthrUi(path.join(root, 'monorepo/apps/a/node_modules/smarthr-ui'), { label: 'monorepo-a' })
    writeSmarthrUi(path.join(root, 'monorepo/apps/b/node_modules/smarthr-ui'), {})
    // exports を持たない(さらに古い) smarthr-ui を利用している
    writeSmarthrUi(path.join(root, 'monorepo/apps/legacy/node_modules/smarthr-ui'), { legacy: true })
    // smarthr-ui 自身
    writeSmarthrUi(path.join(root, 'self'), { label: 'self', version: '4.5.6' })
    writeSmarthrUi(path.join(root, 'self-without-rules'), { version: '4.5.6' })
    // messageId で報告するルールを公開している
    writeSmarthrUi(path.join(root, 'message-id/node_modules/smarthr-ui'), {
      label: 'message-id',
      entry: generateMessageIdEntry(),
    })
    // 公開しているルールの読み込みに失敗する
    writeSmarthrUi(path.join(root, 'broken/node_modules/smarthr-ui'), {
      label: 'broken',
      entry: 'throw new Error("broken entry")',
    })
    writeSmarthrUi(path.join(root, 'missing-dependency/node_modules/smarthr-ui'), {
      label: 'missing',
      entry: 'require("not-installed-package")',
    })
    // 公開しているルールが、依存パッケージの公開されていないパスを読み込んでいる
    writeSmarthrUi(path.join(root, 'not-exported-dependency/node_modules/smarthr-ui'), {
      label: 'not-exported',
      entry: 'require("some-package/internal")',
    })
    writeFile(
      path.join(root, 'not-exported-dependency/node_modules/some-package/package.json'),
      JSON.stringify({ name: 'some-package', exports: { '.': './index.js' } }),
    )
    writeFile(path.join(root, 'not-exported-dependency/node_modules/some-package/index.js'), '')
    // オプションと自動修正を持つルールを公開している
    writeSmarthrUi(path.join(root, 'app/node_modules/smarthr-ui'), { label: 'app', entry: META_ENTRY })
    // 実行ディレクトリとワークスペースで、meta の異なる smarthr-ui を利用している
    writeSmarthrUi(path.join(root, 'mixed/node_modules/smarthr-ui'), { label: 'mixed-root', entry: OTHER_MESSAGES_ENTRY })
    writeSmarthrUi(path.join(root, 'mixed/apps/fix/node_modules/smarthr-ui'), {
      label: 'fix',
      entry: META_ENTRY.replace('context.options[0]?.added', 'true'),
    })
    writeSmarthrUi(path.join(root, 'mixed/apps/suggest/node_modules/smarthr-ui'), { label: 'suggest', entry: SUGGEST_ENTRY })
  })

  afterAll(() => {
    fs.rmSync(root, { recursive: true, force: true })
  })

  it('対象のルールは同梱していない', () => {
    expect(SMARTHR_UI_RULE_NAMES.filter((name) => fs.existsSync(path.join(PLUGIN_DIR, 'rules', name, 'index.js')))).toEqual([])
  })

  describe('ルールの登録', () => {
    it('実行ディレクトリの smarthr-ui がルールを公開している場合、smarthr-ui のルールを登録する', () => {
      const result = run('provided', 'provided/src/deep/a.jsx')

      expect(result.error).toBeUndefined()
      expect(messages(result)).toEqual(['provided'])
    })

    it('smarthr-ui が該当のルールを持たない場合、登録しない', () => {
      expect(run('provided', 'provided/src/a.jsx', { ruleName: 'a11y-trigger-has-button' })).toEqual({ registered: false })
    })

    it('対象外のルールは、smarthr-ui が公開していても登録しない', () => {
      expect(run('provided', 'provided/src/a.jsx', { ruleName: 'unknown-rule' })).toEqual({ registered: false })
    })

    it('本パッケージが持つルールは、smarthr-ui が同名のルールを公開していても本パッケージのものを使う', () => {
      const result = run('provided', 'provided/src/a.jsx', { ruleName: OWN_RULE })

      expect(result.error).toBeUndefined()
      expect(messages(result)).toEqual([])
    })

    it('利用している smarthr-ui がルールを公開していない場合、エラーにする', () => {
      const result = run('old', 'old/src/a.jsx')

      expect(result.registered).toBeUndefined()
      expect(result.error).toMatch(/smarthr-ui\(0\.9\.0\) が ESLint のルールを公開していない/)
      expect(result.error).toMatch(/105\.3\.0 以上に更新してください/)
    })

    it('exports を持たない(さらに古い) smarthr-ui を利用している場合も、エラーにする', () => {
      expect(run('monorepo/apps/legacy', 'monorepo/apps/legacy/src/a.jsx').error).toMatch(/ESLint のルールを公開していない/)
    })

    it('smarthr-ui を利用していない場合、NODE_PATH から参照できる smarthr-ui があっても登録しない', () => {
      expect(run('none', 'none/src/a.jsx')).toEqual({ registered: false })
    })

    it('実行ディレクトリから見て最も近い smarthr-ui がルールを公開していない場合、祖先の smarthr-ui は参照せずエラーにする', () => {
      expect(run('monorepo/apps/b', 'monorepo/apps/b/src/a.jsx').error).toMatch(/ESLint のルールを公開していない/)
    })

    it('smarthr-ui 自身がルールを公開していない場合は、エラーにせず登録しない', () => {
      // HINT: smarthr-ui のリポジトリのルートなど、smarthr-ui という名前でルールを公開していないパッケージが該当する
      expect(run('self-without-rules', 'self-without-rules/src/a.jsx')).toEqual({ registered: false })
    })

    it('smarthr-ui 自身では、smarthr-ui 自身が公開しているルールを登録する', () => {
      expect(messages(run('self', 'self/src/a.jsx'))).toEqual(['self'])
    })

    it('公開しているルールの読み込みに失敗した場合、エラーにする', () => {
      expect(run('broken', 'broken/src/a.jsx').error).toMatch(/broken entry/)
      expect(run('missing-dependency', 'missing-dependency/src/a.jsx').error).toMatch(/not-installed-package/)
      expect(run('not-exported-dependency', 'not-exported-dependency/src/a.jsx').error).toMatch(/some-package/)
    })
  })

  describe('ルールの実装', () => {
    it('lint対象のファイルから見て最も近い smarthr-ui のルールを使う', () => {
      expect(messages(run('monorepo', 'monorepo/src/a.jsx'))).toEqual(['monorepo-root'])
      expect(messages(run('monorepo', 'monorepo/apps/a/src/a.jsx'))).toEqual(['monorepo-a'])
      expect(messages(run('monorepo', 'monorepo/apps/c/src/a.jsx'))).toEqual(['monorepo-root'])
    })

    it('lint対象のファイルから見て最も近い smarthr-ui がルールを公開していない場合、何も検知しない', () => {
      // 祖先や NODE_PATH の smarthr-ui は参照しない
      expect(run('monorepo', 'monorepo/apps/b/src/a.jsx')).toMatchObject({ registered: true, messages: [] })
      // exports を持たない smarthr-ui の場合も同様
      expect(run('monorepo', 'monorepo/apps/legacy/src/a.jsx')).toMatchObject({ registered: true, messages: [] })
    })

    it('smarthr-ui のルールが messageId で報告する場合、smarthr-ui のルールが持つメッセージを使う', () => {
      expect(messages(run('message-id', 'message-id/src/a.jsx'))).toEqual(['smarthr-ui のメッセージ'])
    })
  })

  describe('ルールの meta', () => {
    it('実行ディレクトリの smarthr-ui のルールが持つ meta を使う', () => {
      const result = run('app', 'app/src/a.jsx', { options: ADDED_OPTION })

      expect(result.error).toBeUndefined()
      expect(result.schema[0].properties).toEqual({ added: { type: 'boolean' } })
      expect(result.output).toBe('<DropZone name="fixed" />')
    })

    it('meta と実装のバージョンが食い違っても、自動修正の報告でlintが失敗しない', () => {
      // HINT: meta は実行ディレクトリの smarthr-ui(fixable なし)、実装はワークスペースの smarthr-ui(自動修正あり)になる組み合わせ
      const result = run('mixed', 'mixed/apps/fix/src/a.jsx')

      expect(result.error).toBeUndefined()
      expect(result.fixable).toBe('code')
      expect(result.hasSuggestions).toBe(true)
      expect(result.output).toBe('<DropZone name="fixed" />')
    })

    it('meta と実装のバージョンが食い違っても、messageId を持つ提案の報告でlintが失敗しない', () => {
      // HINT: 実行ディレクトリの smarthr-ui のルールは、ワークスペースの smarthr-ui のルールが使う messageId を持たない
      const result = run('mixed', 'mixed/apps/suggest/src/a.jsx')

      expect(result.error).toBeUndefined()
      expect(result.messages).toEqual([{ message: 'smarthr-ui のメッセージ', suggestions: ['smarthr-ui の提案'] }])
    })
  })
})

describe('findSmarthrUiVersion', () => {
  let root

  beforeAll(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'eslint-plugin-smarthr-version-')))

    writeSmarthrUi(path.join(root, 'app/node_modules/smarthr-ui'), { version: '1.2.3' })
    writeSmarthrUi(path.join(root, 'app/packages/a/node_modules/smarthr-ui'), { version: '2.0.0' })
    writeSmarthrUi(path.join(root, 'self'), { version: '4.5.6' })
    writeFile(path.join(root, 'none/package.json'), '{}')
  })

  afterAll(() => {
    fs.rmSync(root, { recursive: true, force: true })
  })

  it('祖先へ辿って最初に見つかった smarthr-ui のバージョンを返す', () => {
    expect(findSmarthrUiVersion(path.join(root, 'app'))).toBe('1.2.3')
    expect(findSmarthrUiVersion(path.join(root, 'app/src/deep'))).toBe('1.2.3')
    expect(findSmarthrUiVersion(path.join(root, 'app/packages/a/src'))).toBe('2.0.0')
  })

  it('smarthr-ui 自身の場合、自身のバージョンを返す', () => {
    expect(findSmarthrUiVersion(path.join(root, 'self/src'))).toBe('4.5.6')
  })
})

describe('プラグインの version', () => {
  it('smarthr-ui が見つからない場合はプラグインのバージョン、見つかる場合は smarthr-ui のバージョンを含める', () => {
    const run = (cwd) =>
      execFileSync(process.execPath, ['-p', `require(${JSON.stringify(PLUGIN_DIR)}).version`], { cwd, encoding: 'utf8' }).trim()
    const { version } = require('../package.json')
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'eslint-plugin-smarthr-meta-')))

    try {
      // HINT: 読み込み時に tsconfig.json の compilerOptions.paths を要求するルールがあるため用意する
      const tsconfig = JSON.stringify({ compilerOptions: { paths: { '@/*': ['./src/*'] } } })

      writeFile(path.join(root, 'none/tsconfig.json'), tsconfig)
      writeFile(path.join(root, 'app/tsconfig.json'), tsconfig)
      writeSmarthrUi(path.join(root, 'app/node_modules/smarthr-ui'), { version: '1.2.3', label: 'app' })

      expect(run(path.join(root, 'none'))).toBe(version)
      expect(run(path.join(root, 'app'))).toBe(`${version}+smarthr-ui.1.2.3`)
    } finally {
      fs.rmSync(root, { recursive: true, force: true })
    }
  })
})
