const { generateSelectorRegexSource } = require('../libs/util')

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
