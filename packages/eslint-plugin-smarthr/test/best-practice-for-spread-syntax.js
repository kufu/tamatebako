const rule = require('../rules/best-practice-for-spread-syntax')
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

const errorMessage = (code) => `"${code}" は意図しない上書きを防ぐため、spread syntaxでない属性より先に記述してください
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/best-practice-for-spread-syntax`

ruleTester.run('best-practice-for-spread-syntax', rule, {
  valid: [
    { code: `<Fuga {...props} id={props.id || 'ABC'} />` },
    { code: `<Fuga {...props1} {...props2} id="ABC" />` },
    { code: `const hoge = { ...props, id: props.id || 'ABC' }` },
    { code: `const hoge = { ...props1, ...props2, id: 'ABC' }` },
    { code: `dig(target, ...keys.slice(1))` },
    { code: `const { id, ...rest } = props` },
    { code: `const hoge = [id, ...props]` },
    { code: `new Fuga(id, ...props)` },
    { code: `{[...Array(3)].map((_, i) => (i))}`, options: [ { checkType: 'only-jsx' } ], },
    { code: `<Fuga id={props.id || 'ABC'} {...props} />`, options: [ { checkType: 'only-object' } ], },
  ],
  invalid: [
    {
      code: `<Fuga id={props.id || 'ABC'} {...props} />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga {...props} id={props.id || 'ABC'} />`
    },
    {
      code: `<Fuga {...props1} id="ABC" {...props2} />`,
      options: [ { fix: true, checkType: 'only-jsx' } ],
      errors: [  { message: errorMessage('{...props2}') } ],
      output: `<Fuga {...props1} {...props2} id="ABC" />`
    },
    {
      code: `<Fuga id="ABC" {...props1} {...props2} />`,
      options: [ { fix: true, checkType: 'only-jsx' } ],
      errors: [ { message: errorMessage('{...props1}') }, { message: errorMessage('{...props2}') } ],
      output: `<Fuga {...props1} {...props2} id="ABC" />`
    },
    // タグ名・型引数・閉じタグは書かれたとおりに残し、属性の並びだけを変える
    {
      code: `<Fuga.Piyo id="ABC" {...props} />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga.Piyo {...props} id="ABC" />`
    },
    {
      code: `<Fuga.Piyo.Hoge id="ABC" {...props}>child</Fuga.Piyo.Hoge>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga.Piyo.Hoge {...props} id="ABC">child</Fuga.Piyo.Hoge>`
    },
    {
      code: `<this.Fuga id="ABC" {...props} />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<this.Fuga {...props} id="ABC" />`
    },
    {
      code: `<svg:path id="ABC" {...props} />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<svg:path {...props} id="ABC" />`
    },
    {
      code: `<svg:path id="ABC" {...props}>child</svg:path>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<svg:path {...props} id="ABC">child</svg:path>`
    },
    {
      code: `<Fuga id="ABC" {...props}>child</Fuga>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga {...props} id="ABC">child</Fuga>`
    },
    {
      code: `<Fuga id="ABC" {...props1} name={\`fuga-\${i}\`} {...props2} disabled />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props1}') }, { message: errorMessage('{...props2}') } ],
      output: `<Fuga {...props1} {...props2} id="ABC" name={\`fuga-\${i}\`} disabled />`
    },
    // 属性の内側にある要素も、続けて修正される
    {
      code: `<Fuga id="ABC" {...props} icon={<Piyo.Icon alt="" {...iconProps} />} />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') }, { message: errorMessage('{...iconProps}') } ],
      output: `<Fuga {...props} id="ABC" icon={<Piyo.Icon {...iconProps} alt="" />} />`
    },
    // 属性の間の空白・改行・コメントは、元の位置に残る
    {
      code: `<Fuga
  id="ABC"
  name="fuga"
  {...props}
>
  child
</Fuga>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga
  {...props}
  id="ABC"
  name="fuga"
>
  child
</Fuga>`
    },
    // 属性に属するコメント(前置きコメント・行末コメント)は、属性と一緒に移動する
    {
      code: `<Fuga
  id="ABC" // コメント
  {...props}
/>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga
  {...props}
  id="ABC" // コメント
/>`
    },
    {
      code: `<Fuga
  id="x" // 固定のID
  {...rest} // 上書きを許す
/>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...rest}') } ],
      output: `<Fuga
  {...rest} // 上書きを許す
  id="x" // 固定のID
/>`
    },
    {
      code: `<Fuga
  // 固定のID
  id="x"
  /* 上書きを許す */
  {...rest}
>child</Fuga>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...rest}') } ],
      output: `<Fuga
  /* 上書きを許す */
  {...rest}
  // 固定のID
  id="x"
>child</Fuga>`
    },
    // コメントがどの属性に属するかを決められない場合は、自動修正をしない
    {
      code: `<Fuga /* 1 */ id="ABC" /* 2 */ {...props} /* 3 */ />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: null
    },
    {
      code: `<Fuga id="ABC" {...props} /* コメント */ />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: null
    },
    // 行末コメントを持つ属性を、行の終わりでない位置に移動することになる場合も、自動修正をしない
    {
      code: `<Fuga
  id="ABC" name="fuga"
  {...props} // コメント
/>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: null
    },
    {
      code: `<Fuga id="ABC" {...props}/>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga {...props} id="ABC"/>`
    },
    {
      code: `const hoge = { id: props.id || 'ABC', ...props }`,
      options: [ { fix: true, checkType: 'only-object' } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = { ...props, id: props.id || 'ABC' }`
    },
    {
      code: `const hoge = { ...props1, id: 'ABC', ...props2 }`,
      options: [ { fix: true, checkType: 'only-object' } ],
      errors: [ { message: errorMessage('...props2') } ],
      output: `const hoge = { ...props1, ...props2, id: 'ABC' }`
    },
    {
      code: `const hoge = { id: 'ABC', ...props1, ...props2 }`,
      options: [ { fix: true, checkType: 'only-object' } ],
      errors: [ { message: errorMessage('...props1') }, { message: errorMessage('...props2') } ],
      output: `const hoge = { ...props1, ...props2, id: 'ABC' }`
    },
    // オブジェクトも、プロパティの位置はそのままに、内容だけを入れ替える(改行・末尾のカンマは、元の位置に残る)
    {
      code: `const hoge = {
  id: 'ABC',
  name: 'fuga',
  ...props,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = {
  ...props,
  id: 'ABC',
  name: 'fuga',
}`
    },
    {
      code: `const hoge = {
  id: 'ABC',
  ...props
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = {
  ...props,
  id: 'ABC'
}`
    },
    // プロパティに属するコメント(前置きコメント・行末コメント)は、プロパティと一緒に移動する
    {
      code: `const hoge = {
  // 上書きしたい既定値
  id: 1,
  name: "x", // 表示名
  ...rest,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...rest') } ],
      output: `const hoge = {
  ...rest,
  // 上書きしたい既定値
  id: 1,
  name: "x", // 表示名
}`
    },
    {
      code: `const hoge = {
  id: 1,
  /* eslint-disable-next-line no-console */
  log: console.log,
  ...rest,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...rest') } ],
      output: `const hoge = {
  ...rest,
  id: 1,
  /* eslint-disable-next-line no-console */
  log: console.log,
}`
    },
    {
      code: `const hoge = {
  warn: console.warn,
  // eslint-disable-next-line no-console
  log: console.log,
  ...rest,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...rest') } ],
      output: `const hoge = {
  ...rest,
  warn: console.warn,
  // eslint-disable-next-line no-console
  log: console.log,
}`
    },
    {
      code: `const hoge = {
  id: 1,
  // oxlint-disable-next-line no-undef
  ...rest,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...rest') } ],
      output: `const hoge = {
  // oxlint-disable-next-line no-undef
  ...rest,
  id: 1,
}`
    },
    {
      code: `const hoge = {
  id: 1, // 既定のID
  ...rest, // 呼び出し側の指定で上書きする
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...rest') } ],
      output: `const hoge = {
  ...rest, // 呼び出し側の指定で上書きする
  id: 1, // 既定のID
}`
    },
    // 行末コメントが、移動する側・移動先の一方にだけある場合
    {
      code: `const hoge = {
  id: 'ABC', // 1
  ...props,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = {
  ...props,
  id: 'ABC', // 1
}`
    },
    {
      code: `const hoge = {
  id: 'ABC',
  ...props, /* 1 */ // 2
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = {
  ...props, /* 1 */ // 2
  id: 'ABC',
}`
    },
    // 最後のプロパティの後ろにカンマが無い場合(行末コメントは、カンマの後ろに置かれる)
    {
      code: `const hoge = {
  id: 'ABC', // 1
  ...props
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = {
  ...props,
  id: 'ABC' // 1
}`
    },
    {
      code: `const hoge = {
  id: 'ABC',
  ...props // 1
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = {
  ...props, // 1
  id: 'ABC'
}`
    },
    {
      code: `const hoge = {
  // 1
  id: 'ABC', // 2
  /* 3 */
  ...props1, // 4

  /**
   * 5
   */
  name: 'fuga', // 6
  // 7
  // 8
  ...props2 // 9
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props1') }, { message: errorMessage('...props2') } ],
      output: `const hoge = {
  /* 3 */
  ...props1, // 4
  // 7
  // 8
  ...props2, // 9

  // 1
  id: 'ABC', // 2
  /**
   * 5
   */
  name: 'fuga' // 6
}`
    },
    // どのプロパティにも属さないコメント(開き括弧と同じ行、最後のプロパティより後ろの行)は、移動しない
    {
      code: `const hoge = { // 1
  id: 'ABC', // 2
  ...props,
  // 3
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = { // 1
  ...props,
  id: 'ABC', // 2
  // 3
}`
    },
    // コメントがどのプロパティに属するかを決められない場合は、自動修正をしない
    {
      code: `const hoge = { /* 1 */ id: 'ABC' /* 2 */, /* 3 */ ...props /* 4 */ }`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: null
    },
    {
      code: `const hoge = {
  /* 1 */ id: 'ABC',
  ...props,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: null
    },
    {
      code: `const hoge = {
  id: 'ABC' /* 1 */,
  ...props,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: null
    },
    {
      code: `const hoge = {
  id: 'ABC', /* 1 */ name: 'fuga',
  ...props,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: null
    },
    {
      code: `const hoge = {
  id: 'ABC'
  , // 1
  ...props
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: null
    },
    {
      code: `const hoge = { id: 'ABC', ...props /* 1 */ }`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: null
    },
    // コメントを持つプロパティを、行の先頭・終わりでない位置に移動することになる場合も、自動修正をしない
    // (行コメントの後ろに、ほかの内容が続かないようにする)
    {
      code: `const hoge = { id: 'ABC', // 1
  ...props }`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: null
    },
    {
      code: `const hoge = {
  id: 'ABC', // 1
  ...props, name: 'fuga' }`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: null
    },
    {
      code: `const hoge = { id: 'ABC', name: 'fuga',
  // 1
  ...props }`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: null
    },
    // カンマの前後の空白・末尾のカンマも、書かれたとおりに残る
    {
      code: `const hoge = {id:'ABC',...props}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = {...props,id:'ABC'}`
    },
    {
      code: `const hoge = { id: 'ABC' ,...props }`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = { ...props ,id: 'ABC' }`
    },
    {
      code: `const hoge = { id: 'ABC', ...props, }`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = { ...props, id: 'ABC', }`
    },
    {
      code: `const hoge = {
  id: 'ABC'
  , ...props
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = {
  ...props
  , id: 'ABC'
}`
    },
    {
      code: `const hoge = { ...props1, id: 'ABC', ...props2, name: 'fuga' }`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props2') } ],
      output: `const hoge = { ...props1, ...props2, id: 'ABC', name: 'fuga' }`
    },
    // プロパティの内側(値・キー・内側のコメント)は、プロパティと一緒に移動する
    {
      code: `const hoge = { id, [key]: 1, 'a-b': /* 値 */ 2, get piyo() { return 1 }, async *fuga() {}, ...(cond ? props1 : props2) }`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...(cond ? props1 : props2)') } ],
      output: `const hoge = { ...(cond ? props1 : props2), id, [key]: 1, 'a-b': /* 値 */ 2, get piyo() { return 1 }, async *fuga() {} }`
    },
    {
      code: `const hoge = {
  onClick: () => {
    fuga()
  }, // 1
  label: \`1行目
2行目 \${piyo}\`,
  ...props,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = {
  ...props,
  onClick: () => {
    fuga()
  }, // 1
  label: \`1行目
2行目 \${piyo}\`,
}`
    },
    // オブジェクトの外側には触れない
    {
      code: `const fuga = () => ({
  id: 'ABC',
  ...props,
})`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const fuga = () => ({
  ...props,
  id: 'ABC',
})`
    },
    {
      code: `<Fuga
  style={{
    color: 'red', // 既定値
    ...style,
  }}
/>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...style') } ],
      output: `<Fuga
  style={{
    ...style,
    color: 'red', // 既定値
  }}
/>`
    },
    // 入れ子のオブジェクトの両方に違反がある場合、1回の修正では外側だけが直り、内側は次の回で直る
    {
      code: `const hoge = {
  // 1
  piyo: {
    id: 'ABC', // 2
    ...props1,
  }, // 3
  ...props2,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props1') }, { message: errorMessage('...props2') } ],
      output: `const hoge = {
  ...props2,
  // 1
  piyo: {
    id: 'ABC', // 2
    ...props1,
  }, // 3
}`
    },
    {
      code: `const hoge = {
  ...props2,
  // 1
  piyo: {
    id: 'ABC', // 2
    ...props1,
  }, // 3
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props1') } ],
      output: `const hoge = {
  ...props2,
  // 1
  piyo: {
    ...props1,
    id: 'ABC', // 2
  }, // 3
}`
    },
    // spread attributesの直前に空白が無い場合、入れ替えた属性がつながらないように空白を補う
    // (補わないと、disabled readOnly が disabledreadOnly という1つの属性になる)
    {
      code: `<input disabled readOnly{...props} />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<input {...props} disabled readOnly />`
    },
    {
      code: `<Fuga a="1" b{...props} />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga {...props} a="1" b />`
    },
    {
      code: `<Fuga a b="2"{...props} />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga {...props} a b="2" />`
    },
    {
      code: `<Fuga a{...props} b />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga {...props} a b />`
    },
    {
      code: `<Fuga a={1}{...props}b />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga {...props} a={1} b />`
    },
  ]
})

// 型引数を持つ要素は、TypeScriptのparserでのみ解析できる
const tsRuleTester = new RuleTester({
  languageOptions: {
    parser: require('typescript-eslint').parser,
    parserOptions: {
      ecmaFeatures: {
        jsx: true,
      },
    },
  },
})

tsRuleTester.run('best-practice-for-spread-syntax (typescript)', rule, {
  valid: [
    { code: `<Select<User> {...props} id="ABC" />` },
  ],
  invalid: [
    {
      code: `<Select<User> id="ABC" {...props} />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Select<User> {...props} id="ABC" />`
    },
    {
      code: `<Select<Map<string, User>, Key> id="ABC" {...props}>child</Select>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Select<Map<string, User>, Key> {...props} id="ABC">child</Select>`
    },
    {
      code: `<Fuga.Piyo<User> id="ABC" {...props} />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga.Piyo<User> {...props} id="ABC" />`
    },
    {
      code: `const hoge = { id: 'ABC', ...props } as const satisfies Props`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = { ...props, id: 'ABC' } as const satisfies Props`
    },
    {
      code: `const hoge: Props = {
  id: 'ABC' as const, // コメント
  ...(props as Props),
} satisfies Props`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...(props as Props)') } ],
      output: `const hoge: Props = {
  ...(props as Props),
  id: 'ABC' as const, // コメント
} satisfies Props`
    },
  ],
})
