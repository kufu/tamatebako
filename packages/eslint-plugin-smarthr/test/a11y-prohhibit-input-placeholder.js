const rule = require('../rules/a11y-prohibit-input-placeholder')
const RuleTester = require('eslint').RuleTester

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      ecmaFeatures: {
        jsx: true,
      },
    },
  },
})

const DETAIL_LINK = `
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-prohibit-input-placeholder`
const inputMessage = (name) =>
  `${name} にはplaceholder属性は設定せず、別途ヒント用要素の利用を検討してください。(例: '<div><${name} /><Hint>ヒント</Hint></div>')${DETAIL_LINK}`
const allowWithMessage = (name, attributes) => `${name} にはplaceholder属性を単独で設定せず、以下のいずれかの対応を検討してください。${DETAIL_LINK}
 - ${attributes} 属性で説明できる内容の場合、placeholder属性から変更、もしくは併用してください。
 - 上記以外の説明を行いたい場合、ヒント用要素を設置してください。(例: '<div><${name} /><Hint>ヒント</Hint></div>')`
const prohibitWithMessage = (name, attribute) =>
  `${name} には${attribute}が設定されているため、placeholder属性を閲覧出来ません。削除してください。${DETAIL_LINK}`

// smarthr-ui固有のコンポーネント名・属性名を対象にする設定
// HINT: 既定からsmarthr-ui固有の名称を外す前と同じ箇所を検知する
const SMARTHR_UI_OPTION = {
  additionalInputComponentRegex: ['(Date|Wareki|Time)Picker$'],
  componentAttributeRules: [
    { componentRegex: 'Combo(B|b)ox$', allowWithAttributes: ['dropdownHelpMessage'], prohibitWithAttributes: ['defaultItem'] },
  ],
}
const withSmartHRUIOption = (testCase) => ({ ...testCase, options: [SMARTHR_UI_OPTION] })

// オプションの有無に関わらず結果が変わらないケース
const COMMON_VALID = [
  { code: `<input />` },
  { code: `<textarea />` },
  { code: `<Fieldset />` },
  { code: `<Fieldset placeholder="any" />` },
  { code: `<ComboBox />` },
  { code: `<StyledInput />` },
  { code: `<HogeTextarea />` },
  { code: `<FugaFieldset />` },
  { code: `<FugaFieldset placeholder="any" />` },
  { code: `<CustomComboBox />` },
  { code: `<SearchInput />` },
  { code: `<DatePicker />` },
  { code: `<WarekiPicker />` },
  { code: `<TimePicker />` },
  { code: `<CustomSearchInput tooltipMessage="hoge" />` },
  { code: `<ComboBox defaultItem={items[0]} />` },
  { code: `<ComboBox defaultItem={items[0]} dropdownHelpMessage="fuga" />` },
  { code: `<ComboBoxSuffix placeholder="any" />` },
]
const COMMON_INVALID = [
  { code: `<input placeholder />`, errors: [{ message: inputMessage('input') }] },
  { code: `<textarea placeholder="hoge" />`, errors: [{ message: inputMessage('textarea') }] },
  { code: `<StyledInput placeholder={any} />`, errors: [{ message: inputMessage('StyledInput') }] },
  { code: `<HogeTextarea placeholder="any" />`, errors: [{ message: inputMessage('HogeTextarea') }] },
  // 検索用の入力要素も通常の入力要素として扱う
  { code: `<SearchInput placeholder="any" />`, errors: [{ message: inputMessage('SearchInput') }] },
  { code: `<CustomSearchInput tooltipMessage="hoge" placeholder="fuga" />`, errors: [{ message: inputMessage('CustomSearchInput') }] },
]

ruleTester.run('a11y-prohibit-input-placeholder', rule, {
  valid: [
    ...COMMON_VALID,
    ...COMMON_VALID.map(withSmartHRUIOption),
    // 既定ではUIライブラリ固有のコンポーネント名を対象にしない
    { code: `<DatePicker placeholder="any" />` },
    { code: `<HogeDatePicker placeholder="any" />` },
    { code: `<HogeWarekiPicker placeholder="any" />` },
    { code: `<HogeTimePicker placeholder="any" />` },
    // オプションで指定した正規表現に一致しないものは対象にしない
    { code: `<DatePickerSuffix placeholder="any" />`, options: [SMARTHR_UI_OPTION] },
    { code: `<HogeDatePicker placeholder="any" />`, options: [{ additionalInputComponentRegex: ['^DatePicker$'] }] },
    // componentAttributeRules: allowWithAttributesと併用していれば問題ない
    { code: `<ComboBox placeholder="hoge" dropdownHelpMessage="fuga" />`, options: [SMARTHR_UI_OPTION] },
    { code: `<SingleCombobox placeholder="hoge" dropdownHelpMessage={message} />`, options: [SMARTHR_UI_OPTION] },
    {
      code: `<SearchInput tooltipMessage="hoge" placeholder="fuga" />`,
      options: [{ componentAttributeRules: [{ componentRegex: 'SearchInput$', allowWithAttributes: ['tooltipMessage'] }] }],
    },
    {
      code: `<Suggest placeholder="any" helpMessage="hoge" />`,
      options: [{ componentAttributeRules: [{ componentRegex: '^Suggest$', allowWithAttributes: ['description', 'helpMessage'] }] }],
    },
    // componentAttributeRulesに一致しても、placeholderがなければ問題ない
    { code: `<ComboBox dropdownHelpMessage="fuga" />`, options: [SMARTHR_UI_OPTION] },
    // 子要素の属性は対象の要素の属性として扱わない
    {
      code: `<Wrapper><ComboBox placeholder="hoge" dropdownHelpMessage="fuga" /><Any defaultItem={item} /></Wrapper>`,
      options: [SMARTHR_UI_OPTION],
    },
  ],
  invalid: [
    ...COMMON_INVALID,
    ...COMMON_INVALID.map(withSmartHRUIOption),
    // Comboboxは既定で通常の入力要素として扱う(UIライブラリ固有の属性は考慮しない)
    { code: `<HogeComboBox placeholder="any" />`, errors: [{ message: inputMessage('HogeComboBox') }] },
    { code: `<SingleCombobox placeholder="any" />`, errors: [{ message: inputMessage('SingleCombobox') }] },
    { code: `<ComboBox placeholder="hoge" dropdownHelpMessage="fuga" />`, errors: [{ message: inputMessage('ComboBox') }] },
    { code: `<ComboBox defaultItem={items[0]} placeholder="any" />`, errors: [{ message: inputMessage('ComboBox') }] },
    // additionalInputComponentRegex
    { code: `<DatePicker placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: inputMessage('DatePicker') }] },
    { code: `<HogeDatePicker placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: inputMessage('HogeDatePicker') }] },
    { code: `<HogeWarekiPicker placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: inputMessage('HogeWarekiPicker') }] },
    { code: `<HogeTimePicker placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: inputMessage('HogeTimePicker') }] },
    // 追加分は末尾一致を強制しない
    { code: `<EditorField placeholder="any" />`, options: [{ additionalInputComponentRegex: ['^Editor'] }], errors: [{ message: inputMessage('EditorField') }] },
    // 正規表現内の "/" はセレクタを壊さない
    { code: `<EditorField placeholder="any" />`, options: [{ additionalInputComponentRegex: ['^[/]$', '^Editor\\/?Field$'] }], errors: [{ message: inputMessage('EditorField') }] },
    // componentAttributeRules: allowWithAttributesと併用していない
    { code: `<HogeComboBox placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: allowWithMessage('HogeComboBox', 'dropdownHelpMessage') }] },
    { code: `<SingleCombobox placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: allowWithMessage('SingleCombobox', 'dropdownHelpMessage') }] },
    // componentAttributeRules: prohibitWithAttributesと併用している(allowWithAttributesより優先)
    { code: `<ComboBox defaultItem={items[0]} placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: prohibitWithMessage('ComboBox', 'defaultItem') }] },
    {
      code: `<ComboBox defaultItem={items[0]} dropdownHelpMessage="fuga" placeholder="any" />`,
      options: [SMARTHR_UI_OPTION],
      errors: [{ message: prohibitWithMessage('ComboBox', 'defaultItem') }],
    },
    // 子要素の属性は対象の要素の属性として扱わない
    {
      code: `<ComboBox placeholder="any" prefix={<Any dropdownHelpMessage="fuga" />} />`,
      options: [SMARTHR_UI_OPTION],
      errors: [{ message: allowWithMessage('ComboBox', 'dropdownHelpMessage') }],
    },
    // 既定の対象ではないコンポーネントも指定できる
    {
      code: `<Suggest placeholder="any" />`,
      options: [{ componentAttributeRules: [{ componentRegex: '^Suggest$', allowWithAttributes: ['description', 'helpMessage'] }] }],
      errors: [{ message: allowWithMessage('Suggest', 'description、helpMessage') }],
    },
    {
      code: `<SearchInput placeholder="any" />`,
      options: [{ componentAttributeRules: [{ componentRegex: 'SearchInput$', allowWithAttributes: ['tooltipMessage'] }] }],
      errors: [{ message: allowWithMessage('SearchInput', 'tooltipMessage') }],
    },
    // prohibitWithAttributesのみ指定した場合、併用していなければ通常の入力要素と同じ扱い
    {
      code: `<Suggest placeholder="any" />`,
      options: [{ componentAttributeRules: [{ componentRegex: '^Suggest$', prohibitWithAttributes: ['defaultItem'] }] }],
      errors: [{ message: inputMessage('Suggest') }],
    },
    {
      code: `<Suggest placeholder="any" defaultItem={item} />`,
      options: [{ componentAttributeRules: [{ componentRegex: '^Suggest$', prohibitWithAttributes: ['defaultItem'] }] }],
      errors: [{ message: prohibitWithMessage('Suggest', 'defaultItem') }],
    },
    // 複数のruleに一致する場合、先に指定されたruleのみ適用する(重複して検知しない)
    {
      code: `<SearchCombobox placeholder="any" tooltipMessage="hoge" />`,
      options: [
        {
          componentAttributeRules: [
            { componentRegex: 'Combobox$', allowWithAttributes: ['dropdownHelpMessage'] },
            { componentRegex: '^Search', allowWithAttributes: ['tooltipMessage'] },
          ],
        },
      ],
      errors: [{ message: allowWithMessage('SearchCombobox', 'dropdownHelpMessage') }],
    },
    // ruleに一致するものは、通常の入力要素としては重複してチェックしない
    {
      code: `<SuggestInput placeholder="any" />`,
      options: [{ componentAttributeRules: [{ componentRegex: '^SuggestInput$', allowWithAttributes: ['helpMessage'] }] }],
      errors: [{ message: allowWithMessage('SuggestInput', 'helpMessage') }],
    },
  ],
})

describe('a11y-prohibit-input-placeholder: オプションの検証', () => {
  const { Linter } = require('eslint')
  const verify = (option) =>
    new Linter().verify(`<Input />`, [
      {
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { smarthr: { rules: { 'a11y-prohibit-input-placeholder': rule } } },
        rules: { 'smarthr/a11y-prohibit-input-placeholder': ['error', option] },
      },
    ])

  it('属性を1つも指定していないruleはエラーにする', () => {
    expect(() => verify({ componentAttributeRules: [{ componentRegex: 'Combobox$' }] })).toThrow()
    expect(() => verify({ componentAttributeRules: [{ componentRegex: 'Combobox$', allowWithAttributes: [] }] })).toThrow()
  })

  it('属性名として利用できない文字を含む場合はエラーにする', () => {
    expect(() => verify({ componentAttributeRules: [{ componentRegex: 'Combobox$', allowWithAttributes: ['a|b'] }] })).toThrow()
    expect(() => verify({ componentAttributeRules: [{ componentRegex: 'Combobox$', allowWithAttributes: ['a/'] }] })).toThrow()
  })

  it('componentRegexが正規表現として不正な場合は、オプション名付きのエラーにする', () => {
    expect(() => verify({ componentAttributeRules: [{ componentRegex: 'Combobox)', allowWithAttributes: ['a'] }] })).toThrow(
      /componentAttributeRules\[0\]\.componentRegex に正規表現として不正な値が指定されています/,
    )
  })
})
