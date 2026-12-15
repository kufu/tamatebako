const { Linter } = require('eslint')

const { generateSelectorRegexSource, withDefaultOptions } = require('../libs/util')

describe('generateSelectorRegexSource', () => {
  it('未指定・空配列の場合は空文字列を返す', () => {
    expect(generateSelectorRegexSource('anyOption', undefined)).toBe('')
    expect(generateSelectorRegexSource('anyOption', [])).toBe('')
  })

  it('各要素を非キャプチャグループで囲み、"|" で連結する', () => {
    expect(generateSelectorRegexSource('anyOption', ['^Hoge$', 'Fuga|Piyo$'])).toBe('(?:^Hoge$)|(?:Fuga|Piyo$)')
  })

  it('esqueryの正規表現リテラルを壊さないよう "/" を置き換える', () => {
    const source = generateSelectorRegexSource('anyOption', ['a/b', 'a\\/b', '[/]', 'a\\\\/b'])

    expect(source).not.toContain('/')
    expect(source).toBe('(?:a\\x2Fb)|(?:a\\x2Fb)|(?:[\\x2F])|(?:a\\\\\\x2Fb)')
    expect(new RegExp(`^(?:${source})$`).test('a/b')).toBe(true)
    expect(new RegExp(`^(?:${source})$`).test('/')).toBe(true)
    expect(new RegExp(`^(?:${source})$`).test('a\\/b')).toBe(true)
  })

  it('正規表現として不正な値はオプション名付きのエラーにする', () => {
    expect(() => generateSelectorRegexSource('anyOption', ['Hoge)'])).toThrow(/^anyOption に正規表現として不正な値が指定されています: "Hoge\)"/)
    expect(() => generateSelectorRegexSource('anyOption', ['[Hoge'])).toThrow(/^anyOption に正規表現として不正な値が指定されています/)
  })
})

describe('withDefaultOptions', () => {
  const rule = withDefaultOptions(require('../rules/a11y-input-has-name-attribute'), {
    additionalInputComponentRegex: ['DropZone$'],
    additionalRadioComponentRegex: ['RadioButton$'],
  })
  const verify = (code, ...ruleConfigs) =>
    new Linter()
      .verify(code, [
        { languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } }, plugins: { smarthr: { rules: { name: rule } } } },
        ...ruleConfigs.map((config) => ({ rules: { 'smarthr/name': config } })),
      ])
      .map((m) => m.message.split('\n')[0])

  it('オプションを指定していない場合、既定のオプションを適用する', () => {
    expect(verify('<DropZone />', 'error')).toEqual(['DropZone にname属性を指定してください'])
    expect(verify('<RadioButton />', 'error')).toEqual(['RadioButton にグループとなる他のinput[radio]と同じname属性を指定してください'])
  })

  it('利用側が別のオプションを指定しても、既定のオプションは失われない', () => {
    const override = ['error', { checkType: 'allow-spread-attributes' }]

    expect(verify('<DropZone />', 'error', override)).toEqual(['DropZone にname属性を指定してください'])
    // 利用側が指定したオプションも有効
    expect(verify('<DropZone {...props} />', 'error', override)).toEqual([])
    expect(verify('<DropZone {...props} />', 'error')).toEqual(['DropZone にname属性を指定してください'])
  })

  it('利用側が同じオプションを指定した場合、利用側の指定を優先する', () => {
    const override = ['error', { additionalInputComponentRegex: ['Uploader$'] }]

    expect(verify('<DropZone />', 'error', override)).toEqual([])
    expect(verify('<Uploader />', 'error', override)).toEqual(['Uploader にname属性を指定してください'])
    // 指定していないオプションは既定のまま
    expect(verify('<RadioButton />', 'error', override)).toEqual(['RadioButton にグループとなる他のinput[radio]と同じname属性を指定してください'])
  })

  it('元のルールは変更しない', () => {
    const original = require('../rules/a11y-input-has-name-attribute')

    expect(rule).not.toBe(original)
    expect(rule.meta).toBe(original.meta)
    expect(
      new Linter().verify('<DropZone />', [
        { languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } }, plugins: { smarthr: { rules: { name: original } } }, rules: { 'smarthr/name': 'error' } },
      ]),
    ).toEqual([])
  })
})
