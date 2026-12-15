# smarthr/a11y-prohibit-input-placeholder

input や textarea などの入力要素に対してplaceholder属性を設定することを禁止するルールです

## なぜplaceholder属性を利用するべきではないのか

placeholder属性を設定すると**a11yを損なう可能性が高い**ため、可能な限り利用しないでください。<br />
どのような問題が起きるかを以下に列挙します。

### 入力要素に値が入力されている場合、placeholder属性の内容をUI上から確認できなくなる

入力要素に値を設定するとplaceholder属性に設定した値はUI上から閲覧できなくなるブラウザがほとんどです。<br />
仮にplaceholderに**どんな値を入力してほしいか**が設定されている場合、現在入力されている値が正しい値かどうかをユーザーが判断できなくなります。

未入力状態でplaceholderが見えている場合でも、その条件を記憶した状態で値を入力する必要があり、ユーザーの利便性を損ないます。<br />
また、focusした瞬間にplaceholderが非表示になる実装のブラウザは多いため、キーボードのtabキーを多用するユーザーにとっても不便です。


### 要素の入力済み・未入力の判断がしづらくなる

placeholder属性のUI上の表示は薄い灰色となっている実装のブラウザは多いため、問題なく色の濃淡を見分けられるユーザーは未入力と判断することが出来ます。<br />
しかく濃淡の判断がしづらい視覚特性をもつユーザーの場合、**placeholder属性が設定されている場合と実際に値が入力されている場合を判断することが出来ない・困難な場合**もあります。

また未入力・入力済みを判断できる場合でも入力要素毎にその判断を強いることになり、ユーザーの利便性を損ないます。


## placeholderの代替手段について

入力中にも常にユーザーが閲覧できるよう、入力要素とは別に要素を設置してください。

```jsx
<>
  <Input />
  <Hint>30文字以内で入力してください</Hint>
</>
```

## チェック対象について

既定では `input` `textarea` と、名称の末尾が `Input` `Textarea` のコンポーネントのみを対象にします。

UIライブラリ固有のコンポーネントなど、上記の命名に当てはまらない入力要素や、placeholderの代替手段を持つ入力要素は、以下のオプションに名称を正規表現で指定することでチェック方法を変更できます。

- `additionalInputComponentRegex`: 通常の入力要素として扱うコンポーネント。placeholder属性の設定を禁止します
- `additionalComboboxComponentRegex`: コンボボックスとして扱うコンポーネント。placeholder属性の代わりに `dropdownHelpMessage` `defaultItem` 属性の利用を促します
  - `dropdownHelpMessage` 属性と併用している場合、placeholder属性を許容します
  - `defaultItem` 属性と併用している場合、placeholder属性を閲覧出来ないためエラーになります
- `additionalSearchInputComponentRegex`: 検索用の入力要素として扱うコンポーネント。`tooltipMessage` 属性と併用している場合のみ、placeholder属性を許容します

`additionalComboboxComponentRegex` `additionalSearchInputComponentRegex` に一致するコンポーネントは、通常の入力要素としてはチェックされません。

正規表現は部分一致で判定されます。末尾一致・完全一致にしたい場合は `$` `^` を指定してください。

### smarthr-uiを利用している場合の設定例

[smarthr-ui](https://github.com/kufu/smarthr-ui) の入力要素を対象にする場合、以下のように設定してください。

```js
{
  rules: {
    'smarthr/a11y-prohibit-input-placeholder': [
      'error',
      {
        additionalInputComponentRegex: ['(Date|Wareki|Time)Picker$'],
        additionalComboboxComponentRegex: ['Combo(B|b)ox$'],
        additionalSearchInputComponentRegex: ['SearchInput$'],
      },
    ]
  },
}
```

## rules

```js
{
  rules: {
    'smarthr/a11y-prohibit-input-placeholder': [
      'error', // 'warn', 'off'
      // {
      //   additionalInputComponentRegex: ['Picker$'], // 通常の入力要素として扱いたいコンポーネント名を正規表現で入力する
      //   additionalComboboxComponentRegex: ['Combobox$'], // コンボボックスとして扱いたいコンポーネント名を正規表現で入力する
      //   additionalSearchInputComponentRegex: ['SearchInput$'], // 検索用の入力要素として扱いたいコンポーネント名を正規表現で入力する
      // }
    ]
  },
}
```

## ❌ Incorrect

```jsx
<Input placeholder="hoge" />
```

```jsx
// additionalInputComponentRegex: ['Picker$']
<DatePicker placeholder="hoge" />
```

```jsx
// additionalComboboxComponentRegex: ['Combobox$']
<SingleCombobox placeholder="hoge" />
<SingleCombobox placeholder="hoge" defaultItem={item} />
```

```jsx
// additionalSearchInputComponentRegex: ['SearchInput$']
<SearchInput placeholder="hoge" />
```

## ✅ Correct

```jsx
<>
  <Input />
  <Hint>hoge</Hint>
</>
```

```jsx
// additionalComboboxComponentRegex: ['Combobox$']
<SingleCombobox dropdownHelpMessage="hoge" />
<SingleCombobox placeholder="hoge" dropdownHelpMessage="fuga" />
<SingleCombobox defaultItem={item} />
```

```jsx
// additionalSearchInputComponentRegex: ['SearchInput$']
<SearchInput tooltipMessage="hoge" />
<SearchInput tooltipMessage="hoge" placeholder="hoge" />
```
