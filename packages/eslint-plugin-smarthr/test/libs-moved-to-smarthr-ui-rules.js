const fs = require('fs')
const path = require('path')
const { Linter } = require('eslint')

const plugin = require('..')
const { MOVED_TO_SMARTHR_UI_RULE_NAMES, generateMovedToSmarthrUiRules } = require('../libs/moved-to-smarthr-ui-rules')

const lint = (ruleConfigs, code = 'const a = 1') =>
  new Linter().verify(code, [{ plugins: { smarthr: plugin }, rules: ruleConfigs }])

describe('smarthr-ui に移行したルール', () => {
  it('移行したルールと同名の、案内用のルールを登録している', () => {
    expect(MOVED_TO_SMARTHR_UI_RULE_NAMES).toHaveLength(32)

    for (const name of MOVED_TO_SMARTHR_UI_RULE_NAMES) {
      expect(plugin.rules[name]).toBeDefined()
    }
  })

  it('案内用のルールは、実行されると必ずエラーを報告する', () => {
    for (const name of MOVED_TO_SMARTHR_UI_RULE_NAMES) {
      const messages = lint({ [`smarthr/${name}`]: 'error' })

      expect(messages).toHaveLength(1)
      expect(messages[0].ruleId).toBe(`smarthr/${name}`)
      expect(messages[0].message).toContain(`smarthr-ui/${name} を利用してください`)
      expect(messages[0].message).toContain('https://github.com/kufu/smarthr-ui/tree/master/packages/smarthr-ui/eslint')
      // 推奨設定を取り込んでも解消しない場合(指定する順序)と、smarthr-ui を利用していない場合の対処を案内する
      expect(messages[0].message).toContain('より後に指定しているか')
      expect(messages[0].message).toContain('withoutSmarthrUi')
    }
  })

  it('移行前のオプションが指定されていても、オプションの検証で失敗せずにエラーを報告する', () => {
    const messages = lint({ 'smarthr/autofixer-smarthr-ui-migration': ['error', { from: '104', to: '105' }] })

    expect(messages).toHaveLength(1)
    expect(messages[0].message).toContain('smarthr-ui/autofixer-smarthr-ui-migration を利用してください')
  })

  it('無効にしている場合は、何も報告しない', () => {
    const ruleConfigs = Object.fromEntries(MOVED_TO_SMARTHR_UI_RULE_NAMES.map((name) => [`smarthr/${name}`, 'off']))

    expect(lint(ruleConfigs)).toEqual([])
  })

  it('本パッケージが持つルールと名前が重複していない', () => {
    const ownRuleNames = fs
      .readdirSync(path.join(__dirname, '..', 'rules'))
      .filter((dir) => fs.existsSync(path.join(__dirname, '..', 'rules', dir, 'index.js')))

    expect(ownRuleNames.filter((name) => MOVED_TO_SMARTHR_UI_RULE_NAMES.includes(name))).toEqual([])
    expect(Object.keys(plugin.rules).sort()).toEqual([...ownRuleNames, ...MOVED_TO_SMARTHR_UI_RULE_NAMES].sort())
  })

  it('案内用のルールだけを生成する', () => {
    expect(Object.keys(generateMovedToSmarthrUiRules())).toEqual(MOVED_TO_SMARTHR_UI_RULE_NAMES)
  })

  it('案内用のルールの一覧を、config が利用できるように公開している', () => {
    expect(plugin.movedToSmarthrUiRuleNames).toEqual(MOVED_TO_SMARTHR_UI_RULE_NAMES)
  })

  it('プラグインのバージョンは、package.json のものをそのまま使う', () => {
    expect(plugin.version).toBe(require('../package.json').version)
  })
})
