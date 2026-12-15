const rule = require('../rules/a11y-input-has-name-attribute');
const RuleTester = require('eslint').RuleTester;

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      ecmaFeatures: {
        jsx: true,
      },
    },
  },
})

const MESSAGE_SUFFIX = `
 - ブラウザの自動補完が有効化されるなどのメリットがあります
 - より多くのブラウザが自動補完を行える可能性を上げるため、\"/^[a-zA-Z0-9_\\[\\]]+$/\"にmatchするフォーマットで命名してください`
const MESSAGE_RADIO_SUFFIX = `
 - 適切に指定することで同じname属性を指定したinput[radio]とグループが確立され、適切なキーボード操作を行えるようになります${MESSAGE_SUFFIX}`

const DETAIL_LINK = `
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute`
const requireNameMessage = (name) => `${name} にname属性を指定してください${MESSAGE_SUFFIX}${DETAIL_LINK}`
const requireRadioNameMessage = (name) =>
  `${name} にグループとなる他のinput[radio]と同じname属性を指定してください${MESSAGE_RADIO_SUFFIX}${DETAIL_LINK}`
const invalidFormatMessage = (name, value) =>
  `${name} のname属性の値(${value})はブラウザの自動補完が適切に行えない可能性があるため"/^[a-zA-Z0-9_\\[\\]]+$/"にmatchするフォーマットで命名してください${DETAIL_LINK}`

// smarthr-ui固有のコンポーネント名を対象にする設定
// HINT: 既定からsmarthr-ui固有のコンポーネント名を外す前と同じ検知結果になる
const SMARTHR_UI_OPTION = {
  additionalInputComponentRegex: ['InputFile$', '(Date|Wareki|Time)Picker$', 'DropZone$'],
  additionalRadioComponentRegex: ['RadioButton(Panel)?$'],
}
const SMARTHR_UI_INPUT_NAMES = [
  'InputFile',
  'HogeInputFile',
  'DatePicker',
  'WarekiPicker',
  'TimePicker',
  'HogeDatePicker',
  'DropZone',
  'HogeDropZone',
]
// 名称から入力要素であることが明確なため、既定で対象にする名称
const GENERIC_INPUT_NAMES = ['Checkbox', 'HogeCheckBox', 'Combobox', 'SingleCombobox', 'MultiComboBox']
const SMARTHR_UI_RADIO_NAMES = ['RadioButton', 'RadioButtonPanel', 'HogeRadioButton', 'HogeRadioButtonPanel']

ruleTester.run('a11y-input-has-name-attribute', rule, {
  valid: [
    { code: '<input type="radio" name="hoge" />' },
    { code: '<HogeInput type="radio" name="hoge" />' },
    { code: '<HogeRadioButton name="hoge" />' },
    // 既定ではUIライブラリ固有のコンポーネント名を対象にしない
    ...[...SMARTHR_UI_INPUT_NAMES, ...SMARTHR_UI_RADIO_NAMES].flatMap((name) => [
      { code: `<${name} />` },
      { code: `<${name} name="ほげ" />` },
    ]),
    // オプションで対象に追加した場合も、name属性が適切であれば問題ない
    ...[...SMARTHR_UI_INPUT_NAMES, ...SMARTHR_UI_RADIO_NAMES].map((name) => ({
      code: `<${name} name="hoge[0]" />`,
      options: [SMARTHR_UI_OPTION],
    })),
    ...GENERIC_INPUT_NAMES.map((name) => ({ code: `<${name} name="hoge[0]" />` })),
    { code: '<CheckboxSuffix />' },
    { code: '<ComboboxItem />' },
    { code: '<HogeRadioButtonSuffix />', options: [SMARTHR_UI_OPTION] },
    { code: '<DropZoneSuffix />', options: [SMARTHR_UI_OPTION] },
    { code: '<Input name="hoge" />', options: [SMARTHR_UI_OPTION] },
    { code: '<DropZone {...hoge} />', options: [{ ...SMARTHR_UI_OPTION, checkType: 'allow-spread-attributes' }] },
    { code: '<RadioButton {...hoge} />', options: [{ ...SMARTHR_UI_OPTION, checkType: 'allow-spread-attributes' }] },
    // 追加分は末尾一致を強制しない
    { code: '<HogeSelector />', options: [{ additionalInputComponentRegex: ['^FugaSelector$'] }] },
    { code: '<FugaSelectorSuffix />', options: [{ additionalInputComponentRegex: ['^FugaSelector$'] }] },
    { code: '<textarea name="hoge" />' },
    { code: '<HogeTextarea name="hoge" />' },
    { code: '<select name="hoge" />' },
    { code: '<Select name="hoge[0][Fuga]" />' },
    { code: '<Input {...hoge} />', options: [{ checkType: 'allow-spread-attributes' }] },
    { code: '<Input {...args1} {...args2} />', options: [{ checkType: 'allow-spread-attributes' }] },
    { code: '<Input {...args} hoge="fuga" />', options: [{ checkType: 'allow-spread-attributes' }] },
  ],
  invalid: [
    { code: '<input />', errors: [ { message: `input にname属性を指定してください${MESSAGE_SUFFIX}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<input type="date" />', errors: [ { message: `input にname属性を指定してください${MESSAGE_SUFFIX}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<Input type="checkbox" />', errors: [ { message: `Input にname属性を指定してください${MESSAGE_SUFFIX}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<input type="radio" />', errors: [ { message: `input にグループとなる他のinput[radio]と同じname属性を指定してください${MESSAGE_RADIO_SUFFIX}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<HogeInput type="radio" />', errors: [ { message: `HogeInput にグループとなる他のinput[radio]と同じname属性を指定してください${MESSAGE_RADIO_SUFFIX}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<HogeInput type="text" />', errors: [ { message: `HogeInput にname属性を指定してください${MESSAGE_SUFFIX}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    // Checkbox・Comboboxは既定で対象にする(オプションを指定しても変わらない)
    ...GENERIC_INPUT_NAMES.flatMap((name) => [
      { code: `<${name} />`, errors: [{ message: requireNameMessage(name) }] },
      { code: `<${name} {...hoge} />`, errors: [{ message: requireNameMessage(name) }] },
      { code: `<${name} name="ほげ" />`, errors: [{ message: invalidFormatMessage(name, 'ほげ') }] },
      { code: `<${name} />`, options: [SMARTHR_UI_OPTION], errors: [{ message: requireNameMessage(name) }] },
    ]),
    // オプションでUIライブラリ固有のコンポーネント名を対象に追加した場合
    ...SMARTHR_UI_INPUT_NAMES.flatMap((name) => [
      { code: `<${name} />`, options: [SMARTHR_UI_OPTION], errors: [{ message: requireNameMessage(name) }] },
      { code: `<${name} {...hoge} />`, options: [SMARTHR_UI_OPTION], errors: [{ message: requireNameMessage(name) }] },
      { code: `<${name} name="ほげ" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: invalidFormatMessage(name, 'ほげ') }] },
    ]),
    ...SMARTHR_UI_RADIO_NAMES.flatMap((name) => [
      { code: `<${name} />`, options: [SMARTHR_UI_OPTION], errors: [{ message: requireRadioNameMessage(name) }] },
      { code: `<${name} {...hoge} />`, options: [SMARTHR_UI_OPTION], errors: [{ message: requireRadioNameMessage(name) }] },
      { code: `<${name} name="ほげ" />`, options: [SMARTHR_UI_OPTION], errors: [{ message: invalidFormatMessage(name, 'ほげ') }] },
    ]),
    // オプションを指定しても既定の対象はそのまま検知する
    { code: '<input />', options: [SMARTHR_UI_OPTION], errors: [{ message: requireNameMessage('input') }] },
    { code: '<HogeSelect />', options: [SMARTHR_UI_OPTION], errors: [{ message: requireNameMessage('HogeSelect') }] },
    { code: '<input type="radio" />', options: [SMARTHR_UI_OPTION], errors: [{ message: requireRadioNameMessage('input') }] },
    // 追加分は末尾一致を強制しない
    { code: '<FugaSelector />', options: [{ additionalInputComponentRegex: ['^FugaSelector$'] }], errors: [{ message: requireNameMessage('FugaSelector') }] },
    { code: '<ChoiceItem />', options: [{ additionalRadioComponentRegex: ['^Choice'] }], errors: [{ message: requireRadioNameMessage('ChoiceItem') }] },
    // 両方のオプションに一致する場合はradio相当として扱う
    { code: '<ChoiceItem />', options: [{ additionalInputComponentRegex: ['Item$'], additionalRadioComponentRegex: ['^Choice'] }], errors: [{ message: requireRadioNameMessage('ChoiceItem') }] },
    // 正規表現内の "/" はセレクタを壊さない
    { code: '<FugaSelector />', options: [{ additionalInputComponentRegex: ['^[/]$', 'Fuga\\/?Selector$'] }], errors: [{ message: requireNameMessage('FugaSelector') }] },
    { code: '<select />', errors: [ { message: `select にname属性を指定してください${MESSAGE_SUFFIX}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<HogeSelect />', errors: [ { message: `HogeSelect にname属性を指定してください${MESSAGE_SUFFIX}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<textarea />', errors: [ { message: `textarea にname属性を指定してください${MESSAGE_SUFFIX}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<HogeTextarea />', errors: [ { message: `HogeTextarea にname属性を指定してください${MESSAGE_SUFFIX}
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<input type="radio" name="ほげ" />', errors: [ { message: `input のname属性の値(ほげ)はブラウザの自動補完が適切に行えない可能性があるため"/^[a-zA-Z0-9_\\[\\]]+$/"にmatchするフォーマットで命名してください
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<select name="hoge[fuga][0][あいうえお]" />', errors: [ { message: `select のname属性の値(hoge[fuga][0][あいうえお])はブラウザの自動補完が適切に行えない可能性があるため"/^[a-zA-Z0-9_\\[\\]]+$/"にmatchするフォーマットで命名してください
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<Input {...hoge} />', errors: [ { message: `Input にname属性を指定してください
 - ブラウザの自動補完が有効化されるなどのメリットがあります
 - より多くのブラウザが自動補完を行える可能性を上げるため、\"/^[a-zA-Z0-9_\\[\\]]+$/\"にmatchするフォーマットで命名してください
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
    { code: '<Input {...hoge} hoge="fuga" />', options: [{ checkType: 'always' }], errors: [ { message: `Input にname属性を指定してください
 - ブラウザの自動補完が有効化されるなどのメリットがあります
 - より多くのブラウザが自動補完を行える可能性を上げるため、\"/^[a-zA-Z0-9_\\[\\]]+$/\"にmatchするフォーマットで命名してください
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-input-has-name-attribute` } ] },
  ],
});
