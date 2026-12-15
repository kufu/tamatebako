const rule = require('../rules/best-practice-for-tailwind-prohibit-root-margin')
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

const errorMessage = `コンポーネントのルート要素に外側への余白（margin）を設定しないでください。外側の余白は使用する側で制御するべきです。
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/best-practice-for-tailwind-prohibit-root-margin`

ruleTester.run('best-practice-for-tailwind-prohibit-root-margin', rule, {
  valid: [
    // 余白のないコンポーネント
    {
      code: `
        const Button = () => {
          return <button className="shr-bg-blue-500">Click me</button>
        }
      `,
    },
    // コンポーネントのルート以外の要素での余白使用
    {
      code: `
        const Card = () => (
          <div className="shr-bg-white">
            <h2 className="shr-mt-4">Title</h2>
            <p className="shr-mb-2 shr-pt-2">Content</p>
          </div>
        )
      `,
    },
    // returnしない場合
    {
      code: `
        const Card = () => {
          <div className="shr-bg-white">
            <h2 className="shr-mt-4">Title</h2>
            <p className="shr-mb-2 shr-pt-2">Content</p>
          </div>
        }
      `,
    },
    // shr-min などの、shr-m から始まるほかのクラス
    { code: `const Button = () => <button className="shr-min-w-100">Click me</button>` },
    { code: `const Button = () => <button className="shr-min-h-100">Click me</button>` },
    { code: `const Button = () => <button className="shr-max-w-100">Click me</button>` },
    { code: `const Button = () => <button className="shr-max-h-100">Click me</button>` },
    // padding は許可
    { code: `const Button = () => <button className="shr-p-4">Click me</button>` },
    { code: `const Button = () => <button className="shr-pt-4">Click me</button>` },
    { code: `const Button = () => <button className="shr-pb-4">Click me</button>` },
    { code: `const Button = () => <button className="shr-pl-4">Click me</button>` },
    { code: `const Button = () => <button className="shr-pr-4">Click me</button>` },
    // prefixなし・ほかのprefixでも、余白以外のクラスは許可
    { code: `const Button = () => <button className="max-w-100">Click me</button>` },
    { code: `const Button = () => <button className="min-h-100">Click me</button>` },
    { code: `const Button = () => <button className="mix-blend-multiply">Click me</button>` },
    { code: `const Button = () => <button className="tw-max-w-100 tw-min-h-100 tw-mix-blend-multiply">Click me</button>` },
    { code: `const Button = () => <button className="p-4 tw-pt-4">Click me</button>` },
    // 末尾にハイフンが続かないクラス
    { code: `const Button = () => <button className="m">Click me</button>` },
    { code: `const Button = () => <button className="form-mt">Click me</button>` },
    // prefixが2語以上になるクラス
    { code: `const Button = () => <button className="foo-bar-mt-2">Click me</button>` },
    // scroll-marginは外側への余白ではない
    { code: `const Button = () => <button className="scroll-mt-4 scroll-m-2">Click me</button>` },
    { code: `const Button = () => <button className="shr-scroll-mt-4 tw:scroll-m-2">Click me</button>` },
    // prefixとvariantの併用、負の値は従来どおり対象外
    { code: `const Button = () => <button className="md:shr-mt-2">Click me</button>` },
    { code: `const Button = () => <button className="-mt-2 -shr-mt-2">Click me</button>` },
    // 属性として渡したJSX内の要素はルート要素ではないため許可
    { code: `const Field = () => <Input suffix={<span className="ml-2">kg</span>} />` },
    { code: `const Field = () => <Input className="shr-w-full" prefix={<span className="shr-mr-2">¥</span>} />` },
    {
      code: `
        const Field = () => {
          return <Input suffix={<span className="tw-ml-2">kg</span>} />
        }
      `,
    },
    // prefixなし・ほかのprefixでも、コンポーネントのルート以外の要素での余白使用は許可
    {
      code: `
        const Card = () => (
          <div className="bg-white">
            <h2 className="mt-4">Title</h2>
            <p className="tw-mb-2">Content</p>
          </div>
        )
      `,
    },
    // リテラルでないクラス名
    { code: `const Button = () => <button className={shr-mt-2}>Click me</button>` },
    { code: `const Button = () => <button className={shr-pb-4}>Click me</button>` },
  ],
  invalid: [
    // 属性として渡したJSXに余白があっても、ルート要素自体の余白は検知する
    {
      code: `const Field = () => <Input className="ml-2" suffix={<span className="ml-2">kg</span>} />`,
      errors: [{ message: errorMessage }],
    },
    // マージンクラスを持つコンポーネント
    {
      code: `const Button = () => { return <button className="shr-m-4">Click me</button> }`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="shr-mt-4">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => { return <button className="shr-mb-4">Click me</button> }`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="shr-ml-4">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => { return <button className="shr-mr-4">Click me</button> }`,
      errors: [{ message: errorMessage }],
    },
    // 複数の余白クラスを持つコンポーネント
    {
      code: `
        const Card = () => {
          return (
            <div className="shr-mt-4 shr-mb-2 shr-ml-2 shr-mr-2">
              <p>Content</p>
            </div>
          )
        }
      `,
      errors: [{ message: errorMessage }],
    },
    // 他のクラスと組み合わせた余白
    {
      code: `
        const Box = () => (
            <div className="shr-bg-gray-100 shr-ml-2 hoge">
              <p>Content</p>
            </div>
        )
      `,
      errors: [{ message: errorMessage }],
    },
    // prefixなしの余白クラス
    {
      code: `const Button = () => <button className="m-4">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => { return <button className="mt-2">Click me</button> }`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="bg-white mr-0.5 hoge">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="mb-auto">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="ml-px">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    // shr- 以外のprefixの余白クラス
    {
      code: `const Button = () => <button className="tw-mt-2">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => { return <button className="tw-bg-white tw-m-4">Click me</button> }`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="app2-ml-[10px]">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    // 値の形式に関わらず検知する
    {
      code: `const Button = () => <button className="shr-mt-auto">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="shr-m-[unset]">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="shr-mt--0.5">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="shr-mt-large">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="mt-sm">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    // "xxx:" 形式のprefix(tailwindcss v4)
    {
      code: `const Button = () => <button className="tw:mt-2">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    {
      code: `const Button = () => <button className="tw:bg-white tw:m-4">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    // "xxx:" 形式はvariantと区別できないため、prefixなしのvariant付きも検知する
    {
      code: `const Button = () => <button className="md:mt-2">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    // "xxx-" 形式はprefixと区別できないため、「1語 + m-」の独自クラスも検知する
    {
      code: `const Button = () => <button className="item-m-large">Click me</button>`,
      errors: [{ message: errorMessage }],
    },
    // function 宣言によるコンポーネント
    {
      code: `
        function Button() {
          return <button className="shr-m-4">Click me</button>
        }
      `,
      errors: [{ message: errorMessage }],
    },
  ],
})
