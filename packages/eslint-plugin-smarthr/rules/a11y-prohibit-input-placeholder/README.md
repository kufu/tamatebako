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

既定では `input` `textarea` と、名称の末尾が `Input` `Textarea` `Combobox` のコンポーネントを対象にし、placeholder属性の設定を禁止します。

UIライブラリ固有のコンポーネントなど、上記の命名に当てはまらない入力要素や、placeholderの代替手段になる属性を持つ入力要素は、以下のオプションでチェック方法を変更できます。

### additionalInputComponentRegex

通常の入力要素として扱うコンポーネントの名称を、正規表現(文字列)の配列で指定します。placeholder属性の設定を禁止します。

正規表現は部分一致で判定されます。末尾一致・完全一致にしたい場合は `$` `^` を指定してください。

### componentAttributeRules

特定のコンポーネントに対して、他の属性との組み合わせでplaceholder属性を許容・禁止するかを指定します。

| 項目 | 内容 |
| --- | --- |
| `componentRegex` | 対象にするコンポーネントの名称の正規表現(文字列)。部分一致で判定されます |
| `allowWithAttributes` | placeholderの代替手段になる属性の名称の配列。いずれかと併用している場合、placeholder属性を許容します |
| `prohibitWithAttributes` | 併用するとplaceholderを閲覧出来なくなる属性の名称の配列。いずれかが指定されている場合、placeholder属性をエラーにします(`allowWithAttributes` より優先) |

- `allowWithAttributes` `prohibitWithAttributes` は、少なくともどちらかの指定が必要です
- `componentRegex` に一致するコンポーネントは、通常の入力要素としてはチェックされません
- 複数の指定に一致するコンポーネントには、先に指定されたもののみ適用されます

```jsx
// componentAttributeRules: [{ componentRegex: 'Combobox$', allowWithAttributes: ['dropdownHelpMessage'], prohibitWithAttributes: ['defaultItem'] }]

// OK: 代替手段になる属性と併用している
<SingleCombobox placeholder="hoge" dropdownHelpMessage="fuga" />

// NG: placeholder属性を単独で設定している
<SingleCombobox placeholder="hoge" />

// NG: defaultItemが設定されているため、placeholderを閲覧出来ない
<SingleCombobox placeholder="hoge" defaultItem={item} />
<SingleCombobox placeholder="hoge" defaultItem={item} dropdownHelpMessage="fuga" />
```

### smarthr-uiを利用している場合の設定例

[smarthr-ui](https://github.com/kufu/smarthr-ui) の入力要素を対象にする場合、以下のように設定してください。

```js
{
  rules: {
    'smarthr/a11y-prohibit-input-placeholder': [
      'error',
      {
        additionalInputComponentRegex: ['(Date|Wareki|Time)Picker$'],
        componentAttributeRules: [
          {
            componentRegex: 'Combo(B|b)ox$',
            allowWithAttributes: ['dropdownHelpMessage'],
            prohibitWithAttributes: ['defaultItem'],
          },
        ],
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
      //   componentAttributeRules: [
      //     // 特定のコンポーネントに対して、他の属性との組み合わせでplaceholder属性を許容・禁止する
      //     { componentRegex: 'Combobox$', allowWithAttributes: ['dropdownHelpMessage'], prohibitWithAttributes: ['defaultItem'] },
      //   ],
      // }
    ]
  },
}
```

## ❌ Incorrect

```jsx
<Input placeholder="hoge" />
<SingleCombobox placeholder="hoge" />
```

```jsx
// additionalInputComponentRegex: ['Picker$']
<DatePicker placeholder="hoge" />
```

```jsx
// componentAttributeRules: [{ componentRegex: 'Combobox$', allowWithAttributes: ['dropdownHelpMessage'], prohibitWithAttributes: ['defaultItem'] }]
<SingleCombobox placeholder="hoge" />
<SingleCombobox placeholder="hoge" defaultItem={item} />
```

## ✅ Correct

```jsx
<>
  <Input />
  <Hint>hoge</Hint>
</>
```

```jsx
// componentAttributeRules: [{ componentRegex: 'Combobox$', allowWithAttributes: ['dropdownHelpMessage'], prohibitWithAttributes: ['defaultItem'] }]
<SingleCombobox dropdownHelpMessage="hoge" />
<SingleCombobox placeholder="hoge" dropdownHelpMessage="fuga" />
<SingleCombobox defaultItem={item} />
```
