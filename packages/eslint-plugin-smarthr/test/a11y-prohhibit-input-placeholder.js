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
const comboboxMessage = (name) => `${name} にはplaceholder属性は設定せず、以下のいずれか、もしくは組み合わせての対応を検討してください。${DETAIL_LINK}
 - 選択肢をどんな値で絞り込めるかの説明をしたい場合は dropdownHelpMessage 属性に変更してください。
 - 空の値の説明のためにplaceholderを利用している場合は defaultItem 属性に変更してください。
 - 上記以外の説明を行いたい場合、ヒント用要素を設置してください。(例: '<div><${name} /><Hint>ヒント</Hint></div>')`
const comboboxDefaultItemMessage = (name) =>
  `${name} にはdefaultItemが設定されているため、placeholder属性を閲覧出来ません。削除してください。${DETAIL_LINK}`
const searchInputMessage = (name) =>
  `${name} にはplaceholder属性を単独で利用せず、tooltipMessageオプションのみ、もしくはplaceholderとtooltipMessageの併用を検討してください。 (例: '<${name} tooltipMessage="ヒント" />', '<${name} tooltipMessage={hint} placeholder={hint} />')${DETAIL_LINK}`

// smarthr-ui固有のコンポーネント名を対象にする設定
// HINT: 既定からsmarthr-ui固有のコンポーネント名を外す前と同じ検知結果になる
const SMARTHR_UI_OPTION = {
  additionalInputComponentRegex: ['(Date|Wareki|Time)Picker$'],
  additionalComboboxComponentRegex: ['Combo(B|b)ox$'],
  additionalSearchInputComponentRegex: ['SearchInput$'],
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
  { code: `<ComboBox placeholder="hoge" dropdownHelpMessage="fuga" />` },
]
const COMMON_INVALID = [
  { code: `<input placeholder />`, errors: [{ message: inputMessage('input') }] },
  { code: `<textarea placeholder="hoge" />`, errors: [{ message: inputMessage('textarea') }] },
  { code: `<StyledInput placeholder={any} />`, errors: [{ message: inputMessage('StyledInput') }] },
  { code: `<HogeTextarea placeholder="any" />`, errors: [{ message: inputMessage('HogeTextarea') }] },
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
    { code: `<HogeComboBox placeholder="any" />` },
    { code: `<SingleCombobox placeholder="any" />` },
    { code: `<ComboBox defaultItem={items[0]} placeholder="any" />` },
    // additionalSearchInputComponentRegexに一致する場合、tooltipMessageと併用していれば問題ない
    { code: `<CustomSearchInput tooltipMessage="hoge" placeholder="fuga" />`, options: [SMARTHR_UI_OPTION] },
    // オプションで指定した正規表現に一致しないものは対象にしない
    { code: `<DatePickerSuffix placeholder="any" />`, options: [SMARTHR_UI_OPTION] },
    { code: `<ComboBoxSuffix placeholder="any" />`, options: [SMARTHR_UI_OPTION] },
    { code: `<HogeDatePicker placeholder="any" />`, options: [{ additionalInputComponentRegex: ['^DatePicker$'] }] },
  ],
  invalid: [
    ...COMMON_INVALID,
    ...COMMON_INVALID.map(withSmartHRUIOption),
    // 既定では検索用の入力要素も通常の入力要素として扱う
    { code: `<SearchInput placeholder="any" />`, errors: [{ message: inputMessage('SearchInput') }] },
    { code: `<CustomSearchInput tooltipMessage="hoge" placeholder="fuga" />`, errors: [{ message: inputMessage('CustomSearchInput') }] },
    // additionalInputComponentRegex
    { code: `<DatePicker placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: inputMessage('DatePicker') }] },
    { code: `<HogeDatePicker placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: inputMessage('HogeDatePicker') }] },
    { code: `<HogeWarekiPicker placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: inputMessage('HogeWarekiPicker') }] },
    { code: `<HogeTimePicker placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: inputMessage('HogeTimePicker') }] },
    // 追加分は末尾一致を強制しない
    { code: `<EditorField placeholder="any" />`, options: [{ additionalInputComponentRegex: ['^Editor'] }], errors: [{ message: inputMessage('EditorField') }] },
    // 正規表現内の "/" はセレクタを壊さない
    { code: `<EditorField placeholder="any" />`, options: [{ additionalInputComponentRegex: ['^[/]$', '^Editor\\/?Field$'] }], errors: [{ message: inputMessage('EditorField') }] },
    // additionalComboboxComponentRegex
    { code: `<HogeComboBox placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: comboboxMessage('HogeComboBox') }] },
    { code: `<SingleCombobox placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: comboboxMessage('SingleCombobox') }] },
    { code: `<ComboBox defaultItem={items[0]} placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: comboboxDefaultItemMessage('ComboBox') }] },
    // additionalSearchInputComponentRegex
    { code: `<SearchInput placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: searchInputMessage('SearchInput') }] },
    { code: `<CustomSearchInput placeholder="any" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: searchInputMessage('CustomSearchInput') }] },
    // 専用のチェックを行う対象は、通常の入力要素としては重複してチェックしない
    { code: `<SuggestInput placeholder="any" />`, options: [{ additionalComboboxComponentRegex: ['^SuggestInput$'] }], errors: [{ message: comboboxMessage('SuggestInput') }] },
    { code: `<FilterInput placeholder="any" />`, options: [{ additionalSearchInputComponentRegex: ['^FilterInput$'] }], errors: [{ message: searchInputMessage('FilterInput') }] },
  ],
})
