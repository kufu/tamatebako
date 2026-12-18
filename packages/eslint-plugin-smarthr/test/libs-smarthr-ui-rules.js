const { execFileSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const { SMARTHR_UI_RULE_NAMES, findSmarthrUiVersion } = require('../libs/smarthr-ui-rules')

const PLUGIN_DIR = path.join(__dirname, '..')
const TARGET_RULE = 'a11y-input-has-name-attribute'
const BUNDLED_MESSAGE = 'DropZone にname属性を指定してください'

// HINT: jest内のrequireはjest独自の解決を行うため、実際のNode.jsの解決(package.jsonのexports、自己参照、NODE_PATH)を確認できるよう別プロセスで実行する
const RUNNER = `
const [pluginDir, cwd, casesJson] = process.argv.slice(1)
const { Linter } = require('eslint')
const plugin = require(pluginDir)
const result = {}

for (const [label, filename, ruleName] of JSON.parse(casesJson)) {
  try {
    result[label] = new Linter({ cwd })
      .verify(
        '<DropZone />',
        [
          {
            files: ['**/*.jsx'],
            languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
            plugins: { smarthr: plugin },
            rules: { ['smarthr/' + ruleName]: 'error' },
          },
        ],
        { filename },
      )
      .map((m) => m.message.split('\\n')[0])
  } catch (e) {
    result[label] = 'THROW: ' + e.message
  }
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

// messageId で報告するルール。同梱しているルールの meta.messages には無い messageId を使う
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

describe('delegateSmarthrUiRules', () => {
  let root
  let results

  beforeAll(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'eslint-plugin-smarthr-')))

    // ルールを公開している smarthr-ui を利用している
    writeSmarthrUi(path.join(root, 'provided/node_modules/smarthr-ui'), {
      version: '1.2.3',
      label: 'provided',
      ruleNames: [TARGET_RULE, 'best-practice-for-date'],
    })
    // ルールを公開していない(古い) smarthr-ui を利用している
    writeSmarthrUi(path.join(root, 'old/node_modules/smarthr-ui'), {})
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

    const cases = [
      ['provided', 'provided/src/deep/a.jsx', TARGET_RULE],
      ['provided-other-target-rule', 'provided/src/a.jsx', 'a11y-trigger-has-button'],
      ['provided-not-target-rule', 'provided/src/a.jsx', 'best-practice-for-date'],
      ['old', 'old/src/a.jsx', TARGET_RULE],
      ['none', 'none/src/a.jsx', TARGET_RULE],
      ['monorepo-root', 'monorepo/src/a.jsx', TARGET_RULE],
      ['monorepo-a', 'monorepo/apps/a/src/a.jsx', TARGET_RULE],
      ['monorepo-b', 'monorepo/apps/b/src/a.jsx', TARGET_RULE],
      ['monorepo-c', 'monorepo/apps/c/src/a.jsx', TARGET_RULE],
      ['monorepo-legacy', 'monorepo/apps/legacy/src/a.jsx', TARGET_RULE],
      ['self', 'self/src/a.jsx', TARGET_RULE],
      ['message-id', 'message-id/src/a.jsx', TARGET_RULE],
      ['broken', 'broken/src/a.jsx', TARGET_RULE],
      ['missing-dependency', 'missing-dependency/src/a.jsx', TARGET_RULE],
      ['not-exported-dependency', 'not-exported-dependency/src/a.jsx', TARGET_RULE],
    ].map(([label, file, ruleName]) => [label, path.join(root, file), ruleName])

    results = JSON.parse(
      execFileSync(process.execPath, ['-e', RUNNER, PLUGIN_DIR, root, JSON.stringify(cases)], {
        cwd: PLUGIN_DIR,
        env: { ...process.env, NODE_PATH: path.join(root, 'hoisted/node_modules') },
        encoding: 'utf8',
      }),
    )
  })

  afterAll(() => {
    fs.rmSync(root, { recursive: true, force: true })
  })

  it('対象のルールはすべて存在する', () => {
    const ruleNames = fs.readdirSync(path.join(PLUGIN_DIR, 'rules'))

    expect(SMARTHR_UI_RULE_NAMES.filter((name) => !ruleNames.includes(name))).toEqual([])
  })

  it('smarthr-ui がルールを公開している場合、smarthr-ui のルールを使う', () => {
    expect(results.provided).toEqual(['provided'])
  })

  it('smarthr-ui が該当のルールを持たない場合、同梱しているルールを使う', () => {
    expect(results['provided-other-target-rule']).toEqual([])
  })

  it('対象外のルールは、smarthr-ui が同名のルールを公開していても同梱しているルールを使う', () => {
    expect(results['provided-not-target-rule']).toEqual([])
  })

  it('smarthr-ui がルールを公開していない場合、同梱しているルールを使う', () => {
    expect(results.old).toEqual([BUNDLED_MESSAGE])
  })

  it('smarthr-ui を利用していない場合、NODE_PATH から参照できる smarthr-ui があっても同梱しているルールを使う', () => {
    expect(results.none).toEqual([BUNDLED_MESSAGE])
  })

  it('lint対象のファイルから見て最も近い smarthr-ui のルールを使う', () => {
    expect(results['monorepo-root']).toEqual(['monorepo-root'])
    expect(results['monorepo-a']).toEqual(['monorepo-a'])
    // 最も近い smarthr-ui がルールを公開していない場合、さらに祖先の smarthr-ui は参照しない
    expect(results['monorepo-b']).toEqual([BUNDLED_MESSAGE])
    expect(results['monorepo-c']).toEqual(['monorepo-root'])
    // exports を持たない smarthr-ui の場合も、祖先や NODE_PATH の smarthr-ui は参照しない
    expect(results['monorepo-legacy']).toEqual([BUNDLED_MESSAGE])
  })

  it('smarthr-ui 自身のファイルには、smarthr-ui 自身が公開しているルールを使う', () => {
    expect(results.self).toEqual(['self'])
  })

  it('smarthr-ui のルールが messageId で報告する場合、smarthr-ui のルールが持つメッセージを使う', () => {
    expect(results['message-id']).toEqual(['smarthr-ui のメッセージ'])
  })

  it('公開しているルールの読み込みに失敗した場合、エラーにする', () => {
    expect(results.broken).toMatch(/^THROW: .*broken entry/s)
    expect(results['missing-dependency']).toMatch(/^THROW: .*not-installed-package/s)
    expect(results['not-exported-dependency']).toMatch(/^THROW: .*some-package/s)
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
      writeSmarthrUi(path.join(root, 'app/node_modules/smarthr-ui'), { version: '1.2.3' })

      expect(run(path.join(root, 'none'))).toBe(version)
      expect(run(path.join(root, 'app'))).toBe(`${version}+smarthr-ui.1.2.3`)
    } finally {
      fs.rmSync(root, { recursive: true, force: true })
    }
  })
})

describe('ルールの meta', () => {
  // HINT: meta は実行ディレクトリ(cwd)から解決するため、cwd を変えた別プロセスで確認する
  const META_RUNNER = `
const [pluginDir, filename, ruleName, code, optionsJson] = process.argv.slice(1)
// HINT: 実行ディレクトリからは eslint を解決できないため、プラグインのディレクトリから解決する
const { Linter } = require(require.resolve('eslint', { paths: [pluginDir] }))
const plugin = require(pluginDir)
const { meta } = plugin.rules[ruleName]
const result = { fixable: meta.fixable, hasSuggestions: meta.hasSuggestions, schema: meta.schema }
const config = [
  {
    files: ['**/*.jsx'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { smarthr: plugin },
    rules: { ['smarthr/' + ruleName]: ['error', ...JSON.parse(optionsJson)] },
  },
]

try {
  const linter = new Linter({ cwd: process.cwd() })

  result.messages = linter.verify(code, config, { filename }).map((m) => ({
    message: m.message.split('\\n')[0],
    suggestions: (m.suggestions || []).map((s) => s.desc),
  }))
  result.output = linter.verifyAndFix(code, config, { filename }).output
} catch (e) {
  result.error = e.message
}

console.log(JSON.stringify(result))
`
  const MESSAGE_ID_RULE = 'a11y-prohibit-checkbox-or-radio-in-table-cell'
  // 同梱しているルールには無いオプション(added)と自動修正を持つルール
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
  // 同梱しているルールとは異なる messageId だけを持つルール
  const OTHER_MESSAGES_ENTRY = `
const generateRule = () => ({
  meta: { type: 'problem', schema: [], messages: { other: 'other message' } },
  create: () => ({}),
})
module.exports = { rules: { '${MESSAGE_ID_RULE}': generateRule(), '${TARGET_RULE}': generateRule() } }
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
  let root
  const run = (cwd, file, { ruleName = TARGET_RULE, code = '<DropZone />', options = [] } = {}) =>
    JSON.parse(
      execFileSync(process.execPath, ['-e', META_RUNNER, PLUGIN_DIR, path.join(root, file), ruleName, code, JSON.stringify(options)], {
        cwd: path.join(root, cwd),
        encoding: 'utf8',
      }),
    )

  beforeAll(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'eslint-plugin-smarthr-rule-meta-')))

    // HINT: 読み込み時に tsconfig.json の compilerOptions.paths を要求するルールがあるため用意する
    const tsconfig = JSON.stringify({ compilerOptions: { paths: { '@/*': ['./src/*'] } } })

    // 実行ディレクトリで smarthr-ui を利用している
    writeFile(path.join(root, 'app/tsconfig.json'), tsconfig)
    writeSmarthrUi(path.join(root, 'app/node_modules/smarthr-ui'), { label: 'app', entry: META_ENTRY })
    // 実行ディレクトリでは smarthr-ui を利用しておらず、ワークスペースでのみ利用している
    writeFile(path.join(root, 'monorepo/tsconfig.json'), tsconfig)
    writeSmarthrUi(path.join(root, 'monorepo/apps/a/node_modules/smarthr-ui'), { label: 'a', entry: META_ENTRY })
    // 同梱しているルールの schema で指定できるオプションだけで、常に修正を報告する
    writeSmarthrUi(path.join(root, 'monorepo/apps/b/node_modules/smarthr-ui'), {
      label: 'b',
      entry: META_ENTRY.replace('context.options[0]?.added', 'true'),
    })
    // 実行ディレクトリとワークスペースで、メッセージの異なる smarthr-ui を利用している
    writeFile(path.join(root, 'mixed/tsconfig.json'), tsconfig)
    writeSmarthrUi(path.join(root, 'mixed/node_modules/smarthr-ui'), { label: 'mixed-root', entry: OTHER_MESSAGES_ENTRY })
    // ルールを公開していない(古い) smarthr-ui。同梱しているルールが使われる
    writeSmarthrUi(path.join(root, 'mixed/apps/old/node_modules/smarthr-ui'), {})
    writeSmarthrUi(path.join(root, 'mixed/apps/suggest/node_modules/smarthr-ui'), { label: 'suggest', entry: SUGGEST_ENTRY })
  })

  afterAll(() => {
    fs.rmSync(root, { recursive: true, force: true })
  })

  it('実行ディレクトリの smarthr-ui のルールが持つ meta を使う', () => {
    const result = run('app', 'app/src/a.jsx', { options: ADDED_OPTION })

    // 同梱しているルールには無いオプションを指定でき、同梱しているルールは持たない自動修正が適用される
    expect(result.error).toBeUndefined()
    expect(result.schema[0].properties).toEqual({ added: { type: 'boolean' } })
    expect(result.output).toBe('<DropZone name="fixed" />')
  })

  it('実行ディレクトリに smarthr-ui が無い場合、同梱しているルールの meta を使う', () => {
    const result = run('monorepo', 'monorepo/apps/a/src/a.jsx', { options: ADDED_OPTION })

    // 同梱しているルールの schema には無いオプションのため、設定の検証で失敗する
    expect(result.schema[0].properties.added).toBeUndefined()
    expect(result.error).toMatch(/added/)
  })

  it('meta と実装のバージョンが食い違っても、自動修正の報告でlintが失敗しない', () => {
    // HINT: meta は同梱しているルール(fixable なし)、実装はワークスペースの smarthr-ui(自動修正あり)になる組み合わせ
    const result = run('monorepo', 'monorepo/apps/b/src/a.jsx')

    expect(result.error).toBeUndefined()
    expect(result.fixable).toBe('code')
    expect(result.hasSuggestions).toBe(true)
    expect(result.output).toBe('<DropZone name="fixed" />')
  })

  it('meta が smarthr-ui のもので、実装が同梱しているルールになる場合、同梱しているルールのメッセージで報告する', () => {
    // HINT: 実行ディレクトリの smarthr-ui のルールは、同梱しているルールが使う messageId を持たない
    const result = run('mixed', 'mixed/apps/old/src/a.jsx', { ruleName: MESSAGE_ID_RULE, code: '<Td><Checkbox /></Td>' })

    expect(result.error).toBeUndefined()
    expect(result.messages).toHaveLength(1)
    expect(result.messages[0].message).toMatch(/^Td の子孫に Checkbox を置くことはできません/)
  })

  it('meta と実装のバージョンが食い違っても、messageId を持つ提案の報告でlintが失敗しない', () => {
    // HINT: 実行ディレクトリの smarthr-ui のルールは、ワークスペースの smarthr-ui のルールが使う messageId を持たない
    const result = run('mixed', 'mixed/apps/suggest/src/a.jsx')

    expect(result.error).toBeUndefined()
    expect(result.messages).toEqual([{ message: 'smarthr-ui のメッセージ', suggestions: ['smarthr-ui の提案'] }])
  })
})
