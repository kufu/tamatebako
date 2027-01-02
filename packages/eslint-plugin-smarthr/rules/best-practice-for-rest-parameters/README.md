# smarthr/best-practice-for-rest-parameters

- 残余引数(rest parameters)の利用方法を設定するルールです
  - https://developer.mozilla.org/ja/docs/Web/JavaScript/Reference/Functions/rest_parameters
- 残余引数にはrestという名称を設定することを推奨します
  - よく利用される `props` などを利用するとエラーになります
    - コンポーネントが受け取れる属性を定義する際、多用される "Props" 型と勘違いされる可能性を減らすためです
    - 残余引数の時点でコンポーネントが受け取れる属性全てではないことが確定するためpropsの利用を禁止しています
    - `rest` という名称に揃えることで可読性を向上させることが出来ます
  - restがすでに利用されており設定出来ない場合 `xxxRest` というフォーマットが利用出来ます
  - 関数の引数が残余引数の1つだけの場合(例: `(...refs) => {}`)は、内容を表す名称を付けられます
    - この場合の残余引数は「取り出した引数の残り」ではなく、関数が受け取る引数の全てを表すためです。関心が薄い引数の集まりではないため、内容を表す名称(`refs`、`items` など)を付けられます
    - アロー関数・function宣言・function式・メソッド・型定義(`type Fn = (...values: unknown[]) => void` など)のいずれも対象です。型注釈・ジェネリクスの有無は問いません
    - ただし `props`・`args`・`params`・`arguments` という名称は、引数が1つだけでもエラーになります(例: `(...props) => {}`、`(...args) => {}`)。`refs` や `items` と比べて汎用的すぎ、種類の異なる引数をまとめている可能性があるためです。内容を表す名称、もしくは `rest` を付けてください(エラーメッセージでも、その旨を案内します)
      - `values` は、`value` 属性の複数形として内容を表す名称になりうるため、エラーになりません
    - `(a, ...args) => {}` のように他の引数がある場合は、これまでどおり `rest` もしくは `xxxRest` という名称が必要です
    - `(...[a, b]) => {}` のように残余引数を分割代入している場合は、`(a, b) => {}` と書けるため、これまでどおりエラーになります
    - `({ a, ...props }) => {}` のようなオブジェクト・配列の分割代入内の残余引数は、引数が1つでも対象外です(これまでどおりエラーになります)
    - `rest`、`xxxRest` という名称を付けた場合は、引数が1つだけでも、後述の「残余引数内の属性を直接参照することを禁止」の対象になります
- 残余引数以外でrest、もしくはxxxRestというフォーマットの名称を設定することを禁止します
  - restは rest parametersから命名されたjsのイディオムのため、残余引数以外の箇所で利用すると混乱を招くためです
- 残余引数内の属性を直接参照することを禁止します
  - 例: `const hoge = rest.fuga`
  - 例: `const { hoge } = rest`
  - この条件を守る場合、残余引数がそのスコープ内で関心が薄い引数の集まりになり、可読性が向上します
- 残余引数と同時に分割代入したプロパティを、変更せずに`{...rest}`と同じ箇所(JSX要素・オブジェクト)にそのまま渡し直しているだけの場合、分割代入自体が不要なためエラーになります
  - 例: `({ propA, ...rest }) => <Foo {...rest} propA={propA} />`
  - `propA`を分割代入せず`rest`に残しておけば、`{...rest}`経由で自動的に転送されるため、わざわざ取り出して書き戻す必要がありません
  - 対象は以下をすべて満たす場合のみです(誤検知防止のため意図的に限定しています)
    - リネーム(`{ propA: aliased }`)・デフォルト値(`{ propA = false }`)付きの分割代入は対象外
    - `propA`がコンポーネント本体内で他にも参照されている場合は対象外(例: 条件分岐で使っている場合)
    - `{...rest}`と`propA`の受け渡しが別々のJSX要素・オブジェクトにある場合は対象外
    - 残余引数が複数箇所で使われている場合は対象外(分割代入をやめると、渡したくない別の箇所にも値が流れてしまうため)
    - `key`は対象外(スプレッドに含めるとReactが警告を出すため、取り出して個別に渡すのが正しい)
    - 同じJSX要素・オブジェクトに残余引数以外のスプレッドがある場合は対象外(後続のスプレッドに値を上書きされる等、結果が変わる可能性があるため)

## rules

```js
{
  rules: {
    'smarthr/best-practice-for-rest-parameters': ['error', { fix: false }], // 'warn', 'off'
  },
}
```

## options

### fix

残余引数と同時に分割代入したプロパティを冗長に渡し直しているケースの自動修正を有効にするかどうかを指定します。

**デフォルト値**: `false`

```js
{
  rules: {
    'smarthr/best-practice-for-rest-parameters': ['error', { fix: true }],
  },
}
```

## ❌ Incorrect

```js
// 残余引数にrest、xxxRest以外の名称が利用されているためNG
const hoge = (a, b, ...props) => {
  // any
}

// オブジェクトの残余引数の場合も同様のチェックを行うためNG
const hoge = ({ a, b, ...props }) => {
  // any
}

// 引数が残余引数の1つだけでも、props・args・params・argumentsは汎用的すぎる名称のためNG
const hoge = (...props) => {
  // any
}
const hoge = (...args) => {
  // any
}

// 残余引数を分割代入しており、(a, b) => {} と書けるためNG
const hoge = (...[a, b]) => {
  // any
}

// 残余引数ではない箇所で残余引数と勘違いしかねない命名がされているためNG
const hoge = (a, anyRest, b) => {
  // any
}
// 引数以外の場合でも混乱するためNG
const hogeRest = { /* any */ }

// 残余引数内の属性を参照しているためNG
const ComponentA = ({ a, b, ...rest }) => {
  ...

  if (rest.abc) {
    return <Children {...rest} />
  }

  ...
}
const ComponentB = ({ a, b, ...rest }) => {
  ...

  // 残余引数を構造分解することもNG
  const { abc } = rest

  if (abc) {
    return <Children {...rest} />
  }

  ...
}

// propAを分割代入せずrestに残せば自動転送されるため、わざわざ渡し直しているのはNG
const TableScroller = ({ children, fixedHead, ...rest }) => (
  <ScrollerSwitcher {...rest} fixedHead={fixedHead}>{children}</ScrollerSwitcher>
)

// オブジェクトの場合も同様にNG
const useFunctions = ({ onClick, ...rest }) => {
  return { ...rest, onClick }
}
```

## ✅ Correct


```js
// 残余引数にrestという名称が設定されておりOK
const hoge = (a, b, ...rest) => {
  // any
}
const fuga = ({ a, b, ...anyRest }) => {
  // any
}

// 引数が残余引数の1つだけの場合、関数が受け取る引数の全てを表すため、rest以外の名称を許容
const useMergeRefs = <T>(...refs: Array<Ref<T> | undefined>) => {
  // any
}
function sum(...values) {
  // any
}

// 残余引数ではない場合、rest以外の名称を許容
const hoge = (props) => {
  // any
}
const props = { /* any */ }

// 残余引数内の属性を参照しないようにコードが書かれているため許容
// HINT: 残余引数がそのスコープ内で関心が薄い引数の集まりになり、可読性が向上します
const Component = ({ a, b, abc, ...rest }) => {
  ...

  if (abc) {
    return <Children {...rest} abc={abc} />
  }

  ...
}

// propAが他でも参照されている場合は対象外(インライン化できないため)
const Component2 = ({ propA, ...rest }) => {
  if (propA) {
    return <Children {...rest} propA={propA} />
  }
}

// {...rest}とpropAの受け渡しが別々の要素にある場合は対象外
const Component3 = ({ propA, ...rest }) => (
  <Parent {...rest}>
    <Child propA={propA} />
  </Parent>
)
```

## autofix

このルールは自動修正に対応しています。自動修正を有効にするには `fix: true` オプションを指定してください。

```js
// Before
const TableScroller = ({ children, fixedHead, ...rest }) => (
  <ScrollerSwitcher {...rest} fixedHead={fixedHead}>{children}</ScrollerSwitcher>
)

// After
const TableScroller = ({ children, ...rest }) => (
  <ScrollerSwitcher {...rest}>{children}</ScrollerSwitcher>
)
```

### フォーマット

自動修正後はprettierやoxfmtなどのフォーマッターによってインデントや改行が整形されます。

