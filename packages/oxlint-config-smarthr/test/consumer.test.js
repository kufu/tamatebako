import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { beforeAll, describe, expect, test } from 'vitest'

import config from '../index.js'

import { TYPE_AWARE_DEFAULT_RULES } from './typeAwareDefaultRules.js'

// この共有設定を、利用側のプロジェクトが extends で取り込んだ状態を再現して、実際に oxlint を実行するテスト
// - test/fixtures が利用側のプロジェクトにあたる。設定は README の「使い方」と同じ形で書いている
// - 「設定が読み込めるか」だけでは分からないこと(意図した重大度で検知するか、env や型情報つきの実行が利用側に届くか、
//   利用側で上書きできるか)を確かめる

const FIXTURES_DIR = fileURLToPath(new URL('./fixtures/', import.meta.url))
// HINT: 別のバージョンの oxlint で確かめる場合は、OXLINT_BIN に実行ファイルのパスを指定する(AGENTS.md を参照)
const OXLINT_BIN = process.env.OXLINT_BIN || fileURLToPath(new URL('../node_modules/.bin/oxlint', import.meta.url))

// HINT: oxlint(型情報つきの実行では tsgolint も)が応答しなくなった場合に、テストを打ち切るための時間。
// spawnSync は終わるまで Node.js の処理を止めるため、vitest のタイムアウト(testTimeout など)では打ち切れない
const OXLINT_TIMEOUT = 60000

const runOxlint = (args) => {
  // HINT: tsgolint の実行ファイルは、実行したディレクトリから上位に向かって node_modules/.bin の中から探される
  const result = spawnSync(OXLINT_BIN, args, {
    cwd: FIXTURES_DIR,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: OXLINT_TIMEOUT,
  })

  // 起動できなかった場合や、時間切れで打ち切った場合
  if (result.error) {
    throw new Error(`oxlint を実行できませんでした: ${args.join(' ')}\n${result.error.message}`, { cause: result.error })
  }

  try {
    return JSON.parse(result.stdout)
  } catch {
    throw new Error(`oxlint の出力を解釈できませんでした: ${args.join(' ')}\n${result.stdout}\n${result.stderr}`)
  }
}

// 設定ごとに1回だけ oxlint を実行し、ファイルごとの検知結果にまとめる
// - dir: lint の対象にするディレクトリ(test/fixtures からの相対パス)
const lint = (configFile, dir = 'src') => {
  const { diagnostics } = runOxlint(['-c', configFile, '-f', 'json', dir])
  const byFile = new Map()

  for (const { filename, code, severity, message } of diagnostics) {
    const found = byFile.get(filename) ?? []

    found.push({ code, severity, message })
    byFile.set(filename, found)
  }

  const foundBy = (file, ruleName) => (byFile.get(`${dir}/${file}`) ?? []).filter(({ code }) => code === toCode(ruleName))

  return {
    // ファイルの中で、指定したルールが検知した重大度の一覧を返す(検知が無ければ空の配列)
    severitiesOf: (file, ruleName) => [...new Set(foundBy(file, ruleName).map(({ severity }) => severity))],
    // ファイルの中で、指定したルールが出したメッセージの一覧を返す(検知が無ければ空の配列)
    messagesOf: (file, ruleName) => foundBy(file, ruleName).map(({ message }) => message),
  }
}

// ルール名を、oxlint の検知結果の code の形にする(例: 'typescript/dot-notation' → 'typescript(dot-notation)'、'prefer-const' → 'eslint(prefer-const)')
const toCode = (ruleName) => {
  const [scope, name] = ruleName.includes('/') ? ruleName.split('/') : ['eslint', ruleName]

  return `${scope}(${name})`
}

// 設定の値('error'、['error', {...}] など)から、重大度を取り出す
const severityOf = (value) => (Array.isArray(value) ? value[0] : value)
// 設定の重大度を、検知結果の重大度の形にする
const DIAGNOSTIC_SEVERITY = { error: 'error', warn: 'warning' }
// 設定の重大度を、--print-config の出力の形にする
const PRINTED_SEVERITY = { error: 'deny', warn: 'warn', off: 'allow' }

describe('設定の内容', () => {
  test('型情報つきの実行を有効にしている', () => {
    expect(config.options).toEqual({ typeAware: true })
  })

  test('overrides には、ルール(rules)を書いていない', () => {
    // HINT: extends で取り込まれた設定の overrides は、利用側のルートの rules より優先される。
    // overrides にルールを書くと、利用側で調整できなくなる
    for (const override of config.overrides) {
      expect(override.rules ?? {}).toEqual({})
    }
  })

  test('env を、全ファイルを対象にした overrides でも指定している', () => {
    // HINT: ルートの env は、extends で取り込んだ利用側には引き継がれない
    expect(config.overrides).toContainEqual({ files: ['**/*'], env: config.env })
  })

  test('oxlint が既定で有効にする型情報つきのルールは、すべて扱いを明示している', () => {
    // HINT: 明示していないルールは、型情報つきの実行を有効にした利用側で、自動的に実行される。
    // oxlint の更新で増えた場合は、index.js で扱いを決め、test/typeAwareDefaultRules.js と fixtures にも追加する
    const defaults = runOxlint(['--rules', '-f', 'json'])
      .filter(({ category, type_aware: typeAware }) => category === 'correctness' && typeAware)
      .map(({ scope, value }) => `${scope}/${value}`)
      .sort()

    expect(defaults).toEqual([...TYPE_AWARE_DEFAULT_RULES].sort())

    for (const name of defaults) {
      expect(config.rules, `${name} の指定がありません`).toHaveProperty([name])
    }
  })

  test('oxlint が既定で有効にする型情報つきのルールは、すべて有効にしている(無効にしているものが無い)', () => {
    // HINT: oxlint の既定(warn)より弱めない。warn で導入し、問題が無ければ error に変更する
    const severities = TYPE_AWARE_DEFAULT_RULES.map((name) => [name, severityOf(config.rules[name])])

    expect(severities.filter(([, severity]) => severity !== 'warn' && severity !== 'error')).toEqual([])
  })
})

describe('README の設定例どおりに取り込んだ場合', () => {
  let result
  let printed

  beforeAll(() => {
    result = lint('default.config.mjs')
    printed = runOxlint(['-c', 'default.config.mjs', '--print-config'])
  })

  test('設定したルールが、すべて同じ名前・同じ重大度で解釈される', () => {
    // HINT: oxlint のバージョンによっては、ルール名が別のルールとして解釈されることがある
    // (例: 1.65.0 以前の no-implied-eval は、typescript/no-implied-eval として解釈され、型情報つきの実行でしか検査されない)
    // --print-config の出力では、jsx-a11y のルールは jsx_a11y/xxx という名前になる
    const printedRules = Object.fromEntries(
      Object.entries(printed.rules).map(([name, value]) => [name.replace(/^jsx_a11y\//, 'jsx-a11y/'), severityOf(value)]),
    )
    // HINT: 古いバージョンの oxlint は、JS plugin(eslint-plugin-smarthr)のルールを出力しない。その場合は、組み込みのルールだけを確かめる
    const printsPluginRules = Object.keys(printedRules).some((name) => name.startsWith('smarthr/'))
    const unresolved = Object.entries(config.rules)
      .filter(([name]) => printsPluginRules || !name.startsWith('eslint-plugin-smarthr/'))
      .map(([name, value]) => ({
        // eslint-plugin-smarthr のルールは、plugin の名前(smarthr)で出力される
        name: name.replace(/^eslint-plugin-smarthr\//, 'smarthr/'),
        expected: PRINTED_SEVERITY[severityOf(value)],
      }))
      // 無効にしたルールは、出力に含まれないことがある(含まれる場合は allow)
      .filter(({ name, expected }) => (printedRules[name] ?? 'allow') !== expected)
      .map(({ name, expected }) => `${name}: ${expected} のはずが ${printedRules[name] ?? '出力に無い'}`)

    expect(unresolved).toEqual([])
  })

  // HINT: 重大度は、eslint-config-smarthr が TypeScript のファイルで使っている重大度と同じ
  test.each([
    ['arrow-body-style', 'error', 'rules/arrow-body-style.ts'],
    ['object-shorthand', 'error', 'rules/object-shorthand.ts'],
    ['prefer-regex-literals', 'error', 'rules/prefer-regex-literals.ts'],
    ['prefer-const', 'error', 'rules/prefer-const.ts'],
    ['prefer-spread', 'error', 'rules/prefer-spread.ts'],
    ['prefer-arrow-callback', 'warning', 'rules/prefer-arrow-callback.ts'],
    ['sort-imports', 'error', 'rules/sort-imports.ts'],
    ['react/jsx-curly-brace-presence', 'error', 'rules/jsx-curly-brace-presence-props.tsx'],
  ])('%s が、%s で検知する', (ruleName, severity, file) => {
    expect(result.severitiesOf(file, ruleName)).toEqual([severity])
  })

  test('react/jsx-curly-brace-presence は、children の波括弧を検知しない', () => {
    expect(result.severitiesOf('rules/jsx-curly-brace-presence-children.tsx', 'react/jsx-curly-brace-presence')).toEqual([])
  })

  test('no-redeclare は、型と値を同じ名前で宣言している箇所を検知しない', () => {
    expect(result.severitiesOf('rules/no-redeclare.ts', 'no-redeclare')).toEqual([])
  })

  test('no-implicit-globals は、CommonJS の .js のトップレベルの宣言を検知しない', () => {
    // HINT: oxlint は、import・export を持たない .js のファイルをスクリプトとして扱うため、
    // no-implicit-globals を有効にすると、CommonJS の .js で誤って検知する
    expect(result.severitiesOf('rules/commonjs-module.js', 'no-implicit-globals')).toEqual([])
  })

  test('env が利用側に届き、no-implied-eval が setTimeout の文字列の実行を検知する', () => {
    // HINT: 利用側の設定(default.config.mjs)には env を書いていない
    expect(result.severitiesOf('rules/no-implied-eval.ts', 'no-implied-eval')).toEqual(['error'])
  })

  test.each([
    ['typescript/dot-notation', 'type-aware/dot-notation.ts'],
    ['typescript/return-await', 'type-aware/return-await.ts'],
  ])('型情報つきの実行が有効になり、%s が error で検知する', (ruleName, file) => {
    expect(result.severitiesOf(file, ruleName)).toEqual(['error'])
  })

  test.each(TYPE_AWARE_DEFAULT_RULES)('oxlint が既定で有効にする %s は、設定した重大度のとおりに扱われる', (ruleName) => {
    // HINT: 期待値は index.js の指定から求める(off なら検知しない。warn・error なら、その重大度で検知する)
    const severity = severityOf(config.rules[ruleName])
    const expected = severity === 'off' ? [] : [DIAGNOSTIC_SEVERITY[severity]]

    expect(result.severitiesOf(`type-aware-defaults/${ruleName.split('/')[1]}.ts`, ruleName)).toEqual(expected)
  })
})

describe('利用側が、ルートの rules で上書きした場合', () => {
  let result

  beforeAll(() => {
    result = lint('rules-override.config.mjs')
  })

  test('共有設定が error にしているルールを、無効にできる', () => {
    expect(result.severitiesOf('rules/prefer-const.ts', 'prefer-const')).toEqual([])
  })

  test.each(TYPE_AWARE_DEFAULT_RULES)('%s を、error で有効にできる', (ruleName) => {
    // HINT: fixtures の違反が、実際にそのルールで検知されることの確認も兼ねている
    expect(result.severitiesOf(`type-aware-defaults/${ruleName.split('/')[1]}.ts`, ruleName)).toEqual(['error'])
  })
})

describe('利用側が、oxlint が既定で有効にする型情報つきのルールを、ルートの rules で無効にした場合', () => {
  let result

  beforeAll(() => {
    result = lint('type-aware-defaults-off.config.mjs')
  })

  test.each(TYPE_AWARE_DEFAULT_RULES)('%s を、無効にできる', (ruleName) => {
    expect(result.severitiesOf(`type-aware-defaults/${ruleName.split('/')[1]}.ts`, ruleName)).toEqual([])
  })

  test('型情報を使わない no-implied-eval は、typescript/no-implied-eval を無効にしても検知する(別のルール)', () => {
    expect(result.severitiesOf('type-aware-defaults/no-implied-eval.ts', 'no-implied-eval')).toEqual(['error'])
  })

  test('ほかの型情報つきのルールは、引き続き検知する', () => {
    expect(result.severitiesOf('type-aware/dot-notation.ts', 'typescript/dot-notation')).toEqual(['error'])
  })
})

describe('tsconfig で strictNullChecks(strict)が無効のプロジェクトの場合', () => {
  // HINT: test/fixtures/src-no-strict-null-checks は、strict を無効にした tsconfig.json を持つ
  // (型情報つきの実行は、ファイルごとに最寄りの tsconfig.json を使う)
  const RULE_NAME = 'typescript/no-useless-default-assignment'
  const REQUIRES_STRICT_NULL_CHECKS = /requires the `strictNullChecks` compiler option/

  test('typescript/no-useless-default-assignment が、違反の無いファイルを含むすべてのファイルで、strictNullChecks を求める警告を出す', () => {
    const result = lint('default.config.mjs', 'src-no-strict-null-checks')

    for (const file of ['no-useless-default-assignment.ts', 'no-violation.ts']) {
      expect(result.messagesOf(file, RULE_NAME).filter((message) => REQUIRES_STRICT_NULL_CHECKS.test(message))).toHaveLength(1)
      expect(result.severitiesOf(file, RULE_NAME)).toEqual([DIAGNOSTIC_SEVERITY[severityOf(config.rules[RULE_NAME])]])
    }
  })

  test('strictNullChecks が有効のプロジェクトでは、その警告は出ない', () => {
    const result = lint('default.config.mjs')
    const messages = result.messagesOf('type-aware-defaults/no-useless-default-assignment.ts', RULE_NAME)

    expect(messages).toHaveLength(1)
    expect(messages.filter((message) => REQUIRES_STRICT_NULL_CHECKS.test(message))).toEqual([])
  })

  test('利用側のルートの rules で無効にすると、警告は出ない', () => {
    const result = lint('type-aware-defaults-off.config.mjs', 'src-no-strict-null-checks')

    for (const file of ['no-useless-default-assignment.ts', 'no-violation.ts']) {
      expect(result.severitiesOf(file, RULE_NAME)).toEqual([])
    }
  })
})

describe('利用側が、型情報つきの実行を無効にした場合(options.typeAware: false)', () => {
  let result

  beforeAll(() => {
    result = lint('type-aware-off.config.mjs')
  })

  test.each([
    ['typescript/dot-notation', 'type-aware/dot-notation.ts'],
    ['typescript/return-await', 'type-aware/return-await.ts'],
  ])('%s は実行されない(エラーにもならない)', (ruleName, file) => {
    expect(result.severitiesOf(file, ruleName)).toEqual([])
  })

  test.each(TYPE_AWARE_DEFAULT_RULES)('oxlint が既定で有効にする %s は実行されない', (ruleName) => {
    expect(result.severitiesOf(`type-aware-defaults/${ruleName.split('/')[1]}.ts`, ruleName)).toEqual([])
  })

  test('型情報が不要なルールは、引き続き検知する', () => {
    expect(result.severitiesOf('rules/prefer-const.ts', 'prefer-const')).toEqual(['error'])
  })
})
