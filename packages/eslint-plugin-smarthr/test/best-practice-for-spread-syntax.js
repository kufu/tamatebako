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
    {
      code: `<Fuga
  id="ABC" // コメント
  {...props}
/>`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga
  {...props} // コメント
  id="ABC"
/>`
    },
    {
      code: `<Fuga /* 1 */ id="ABC" /* 2 */ {...props} /* 3 */ />`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('{...props}') } ],
      output: `<Fuga /* 1 */ {...props} /* 2 */ id="ABC" /* 3 */ />`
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
    // オブジェクトも、プロパティの位置はそのままに、内容だけを入れ替える(改行・コメント・末尾のカンマは、元の位置に残る)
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
    // コメントはプロパティと一緒には移動せず、元の位置に残る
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
  // 上書きしたい既定値
  ...rest,
  id: 1, // 表示名
  name: "x",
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
  /* eslint-disable-next-line no-console */
  id: 1,
  log: console.log,
}`
    },
    {
      code: `const hoge = {
  id: 1,
  // oxlint-disable-next-line no-console
  log: console.log,
  ...rest,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...rest') } ],
      output: `const hoge = {
  ...rest,
  // oxlint-disable-next-line no-console
  id: 1,
  log: console.log,
}`
    },
    {
      code: `const hoge = { /* 1 */ id: 'ABC' /* 2 */, /* 3 */ ...props /* 4 */ }`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props') } ],
      output: `const hoge = { /* 1 */ ...props /* 2 */, /* 3 */ id: 'ABC' /* 4 */ }`
    },
    {
      code: `const hoge = {
  id: 'ABC', // 1
  ...props1, // 2

  name: 'fuga', // 3
  ...props2 // 4
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props1') }, { message: errorMessage('...props2') } ],
      output: `const hoge = {
  ...props1, // 1
  ...props2, // 2

  id: 'ABC', // 3
  name: 'fuga' // 4
}`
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
  },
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
  },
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
    ...style, // 既定値
    color: 'red',
  }}
/>`
    },
    // 入れ子のオブジェクトの両方に違反がある場合、1回の修正では外側だけが直り、内側は次の回で直る
    {
      code: `const hoge = {
  piyo: {
    id: 'ABC',
    ...props1,
  },
  ...props2,
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props1') }, { message: errorMessage('...props2') } ],
      output: `const hoge = {
  ...props2,
  piyo: {
    id: 'ABC',
    ...props1,
  },
}`
    },
    {
      code: `const hoge = {
  ...props2,
  piyo: {
    id: 'ABC',
    ...props1,
  },
}`,
      options: [ { fix: true } ],
      errors: [ { message: errorMessage('...props1') } ],
      output: `const hoge = {
  ...props2,
  piyo: {
    ...props1,
    id: 'ABC',
  },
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
  ...(props as Props), // コメント
  id: 'ABC' as const,
} satisfies Props`
    },
  ],
})
