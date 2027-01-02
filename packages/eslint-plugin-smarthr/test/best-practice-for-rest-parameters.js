const rule = require('../rules/best-practice-for-rest-parameters')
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
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/best-practice-for-rest-parameters`
const ERROR_REST_NAME = `残余引数には /(^r|R)est$/ とマッチする名称を指定してください${DETAIL_LINK}`
const errorTooGenericOnlyParameterName = (name) => `"${name}" は汎用的すぎる名称のため、引数の内容を表す名称(refs、itemsなど)、もしくは /(^r|R)est$/ とマッチする名称を指定してください${DETAIL_LINK}`
const ERROR_NOT_REST_NAME = `残余引数以外に /(^r|R)est$/ とマッチする名称を利用しないでください${DETAIL_LINK}
 - 残余引数(rest parameters)と混同する可能性があるため別の名称に修正してください`
const ERROR_REST_CHILD_REF = `残余引数内の属性を参照しないでください${DETAIL_LINK}`
const redundantPassthroughMessage = (propName, restName) => `"${propName}"は変更されずに残余引数(${restName})と同じ箇所にそのまま渡されているだけのため、分割代入せず${restName}からまとめて渡すことができます${DETAIL_LINK}`

ruleTester.run('best-practice-for-rest-parameters', rule, {
  valid: [
    { code: `const hoge = (...rest) => {}` },
    { code: `const hoge = (a, b, ...rest) => {}` },
    { code: `const hoge = ({ a, b, ...anyRest }) => {}` },
    { code: `const hoge = (props) => {}` },
    { code: `const props = {}` },
    { code: `const hoge = { fuga: rest }` },
    { code: `const hoge = hogeRest` },
    { code: `const hoge = hoge.rest.fuga` },
    { code: `const hoge = { ...anyRest }` },
    { code: `const hoge = [rest]` },
    { code: `hoge(fugaRest)` },
    { code: `<Any {...rest} />` },
    { code: `
      const removeKey = (key, obj) => {
        const { [key]: _removed, ...rest } = obj
        return rest
      }
    ` },
    { code: `const removeIdAttr = ({ id: _id, ...rest }) => rest` },
    // in演算子のleftにrestがあるケースは検知しない（rightのみ検知）
    { code: `const hoge = (...rest) => { if (rest in obj) return null }` },

    // 冗長な受け渡しチェック: propAが他でも使われている場合は対象外
    { code: `
      const Component = ({ a, b, abc, ...rest }) => {
        if (abc) {
          return <Children {...rest} abc={abc} />
        }
      }
    ` },
    // リネームされている場合は対象外
    { code: `const hoge = ({ a: b, ...rest }) => <Foo {...rest} a={b} />` },
    // デフォルト値がある場合は対象外
    { code: `const hoge = ({ a = false, ...rest }) => <Foo {...rest} a={a} />` },
    // {...rest}とpropA={propA}が別のJSX要素にある場合は対象外
    { code: `
      const hoge = ({ a, ...rest }) => (
        <Parent {...rest}>
          <Child a={a} />
        </Parent>
      )
    ` },
    // オブジェクト版: propAが他でも使われている場合は対象外
    { code: `
      const hoge = ({ a, ...rest }) => {
        if (a) return { ...rest, a }
      }
    ` },
    // restが複数箇所で使われている場合、分割代入をやめると別の箇所にも値が流れるため対象外
    { code: `const Th = ({ sort, onSort, ...rest }) => sort ? <SortableTh {...rest} sort={sort} onSort={onSort} /> : <ActualTh {...rest} />` },
    { code: `
      const hoge = ({ a, ...rest }) => {
        log(rest)
        return { ...rest, a }
      }
    ` },
    // keyはスプレッドに含めるとReactが警告を出すため対象外
    { code: `const List = ({ items }) => items.map(({ key, ...rest }) => <Item {...rest} key={key} />)` },
    // rest以外のスプレッドが同じ箇所にある場合、上書き順が変わる可能性があるため対象外
    { code: `const hoge = ({ icon, ...rest }) => <Text {...rest} {...typography} icon={icon} />` },
    { code: `const hoge = ({ a, ...rest }) => ({ ...rest, ...other, a })` },
    // restが別スコープでシャドーイングされている場合、名前が同じでも別の変数のため対象外(JSX)
    { code: `
      const hoge = ({ a, ...rest }) => {
        return items.map(({ x, ...rest }) => <Foo {...rest} a={a} />)
      }
    ` },
    // restが別スコープでシャドーイングされている場合、名前が同じでも別の変数のため対象外(オブジェクト)
    { code: `
      const hoge = ({ a, ...rest }) => {
        return items.map(({ x, ...rest }) => ({ ...rest, a }))
      }
    ` },

    // 引数が残余引数の1つだけの場合、関数が受け取る引数の全てを表すため、名称を問わない
    { code: `const hoge = (...items) => {}` },
    { code: `function hoge(...items) {}` },
    { code: `const hoge = function (...items) {}` },
    { code: `const hoge = { fuga(...items) {} }` },
    { code: `class Hoge { fuga(...items) {} }` },
    { code: `const hoge = async (...items) => {}` },
    // 名称がrestではない場合、要素を参照しても残余引数内の属性の参照としては扱わない
    { code: `const hoge = (...refs) => refs.map((ref) => ref.current)` },
  ],
  invalid: [
    { code: `const hoge = ({ ...rest }) => {}`, errors: [ { message: `意味のない残余引数のため、単一の引数に変更してください${DETAIL_LINK}` } ] },
    { code: `const hoge = (a, b, ...any) => {}`, errors: [ { message: ERROR_REST_NAME } ] },
    // 残余引数の1つだけではない場合は、引き続き名称を検知する
    { code: `const hoge = (a, ...args) => {}`, errors: [ { message: ERROR_REST_NAME } ] },
    { code: `function hoge(a, ...args) {}`, errors: [ { message: ERROR_REST_NAME } ] },
    { code: `class Hoge { fuga(a, ...args) {} }`, errors: [ { message: ERROR_REST_NAME } ] },
    // 引数が1つでも、残余引数を分割代入している場合は `(a, b) => {}` と書けるため、引き続き検知する
    { code: `const hoge = (...[a, b]) => {}`, errors: [ { message: ERROR_REST_NAME } ] },
    // 引数が1つでも、オブジェクト・配列の分割代入内の残余引数は引き続き検知する
    { code: `const hoge = ({ a, ...props }) => {}`, errors: [ { message: ERROR_REST_NAME } ] },
    { code: `const hoge = ([a, ...others]) => {}`, errors: [ { message: ERROR_REST_NAME } ] },
    // 引数が残余引数の1つだけでも、名称がrestの場合は引き続き属性の参照を検知する
    { code: `const hoge = (...rest) => rest.length`, errors: [ { message: ERROR_REST_CHILD_REF } ] },
    { code: `const hoge = ({ a, b, ...restHoge }) => {}`, errors: [ { message: ERROR_REST_NAME } ] },
    { code: `const hoge = (rest) => {}`, errors: [ { message: ERROR_NOT_REST_NAME } ] },
    { code: `const hogeRest = {}`, errors: [ { message: ERROR_NOT_REST_NAME } ] },
    { code: `const hoge = (a, b, rest) => {}`, errors: [ { message: ERROR_NOT_REST_NAME } ] },
    { code: `const hoge = ({ a: anyRest, b }) => {}`, errors: [ { message: ERROR_NOT_REST_NAME } ] },
    { code: `const rest = {}`, errors: [ { message: ERROR_NOT_REST_NAME } ] },
    { code: `const hoge = { hogeRest }`, errors: [ { message: ERROR_NOT_REST_NAME } ] },
    { code: `const hoge = { rest: fuga }`, errors: [ { message: ERROR_NOT_REST_NAME } ] },
    { code: `const hoge = rest.hoge`, errors: [ { message: ERROR_REST_CHILD_REF } ] },
    { code: `const hoge = anyRest.hoge.fuga`, errors: [ { message: ERROR_REST_CHILD_REF } ] },
    { code: `const { any } = rest`, errors: [ { message: ERROR_REST_CHILD_REF } ] },
    // in演算子の右辺も内部属性へのアクセスなのでエラー
    { code: `const hoge = (...rest) => { if ('userMap' in rest) return null }`, errors: [ { message: ERROR_REST_CHILD_REF } ] },
    { code: `const hoge = ({ id, ...rest }) => 'key' in rest`, errors: [ { message: ERROR_REST_CHILD_REF } ] },
    // in演算子とプロパティアクセスの両方でエラー（2つ）
    { code: `const hoge = (...rest) => { if ('userMap' in rest) return rest.userMap }`, errors: [ { message: ERROR_REST_CHILD_REF }, { message: ERROR_REST_CHILD_REF } ] },
    // 極端なケース: rest in rest（rightのrestのみエラー）
    { code: `const hoge = (...rest) => { if (rest in rest) return null }`, errors: [ { message: ERROR_REST_CHILD_REF } ] },
    // hogeRest in rest（rightのrestにエラー）
    { code: `const hoge = (...rest) => { if (hogeRest in rest) return null }`, errors: [ { message: ERROR_REST_CHILD_REF } ] },
    // rest in hogeRest（rightのhogeRestにエラー）
    { code: `const hoge = ({ id, ...rest }) => { if (rest in hogeRest) return null }`, errors: [ { message: ERROR_REST_CHILD_REF } ] },

    // 冗長な受け渡し: JSX属性として同じ要素にそのまま渡しているだけ
    {
      code: `const hoge = ({ children, fixedHead, ...rest }) => (<ScrollerSwitcher {...rest} fixedHead={fixedHead}>{children}</ScrollerSwitcher>)`,
      errors: [ { message: redundantPassthroughMessage('fixedHead', 'rest') } ],
    },
    // 自動修正(fix: true)
    // HINT: JSX属性はカンマ区切りではないため、削除後に前後の空白が1つ残る
    // (フォーマットはprettier/oxfmt任せのため許容。既存ルールの方針と同様)
    {
      code: `const hoge = ({ children, fixedHead, ...rest }) => (<ScrollerSwitcher {...rest} fixedHead={fixedHead}>{children}</ScrollerSwitcher>)`,
      output: `const hoge = ({ children, ...rest }) => (<ScrollerSwitcher {...rest} >{children}</ScrollerSwitcher>)`,
      options: [{ fix: true }],
      errors: [ { message: redundantPassthroughMessage('fixedHead', 'rest') } ],
    },
    // fix未指定(デフォルトfalse)の場合は自動修正されない
    {
      code: `const hoge = ({ a, ...rest }) => <Foo {...rest} a={a} />`,
      errors: [ { message: redundantPassthroughMessage('a', 'rest') } ],
    },
    // 分割代入の先頭のプロパティの場合の自動修正(カンマの扱い確認)
    {
      code: `const hoge = ({ a, b, ...rest }) => <Foo {...rest} a={a} />`,
      output: `const hoge = ({ b, ...rest }) => <Foo {...rest}  />`,
      options: [{ fix: true }],
      errors: [ { message: redundantPassthroughMessage('a', 'rest') } ],
    },
    // オブジェクト版: shorthandでの冗長な受け渡し
    {
      code: `const hoge = ({ a, ...rest }) => ({ ...rest, a })`,
      output: `const hoge = ({ ...rest }) => ({ ...rest })`,
      options: [{ fix: true }],
      errors: [ { message: redundantPassthroughMessage('a', 'rest') } ],
    },
    // オブジェクト版: 明示的な `a: a` での冗長な受け渡し
    {
      code: `const hoge = ({ a, ...rest }) => ({ ...rest, a: a })`,
      output: `const hoge = ({ ...rest }) => ({ ...rest })`,
      options: [{ fix: true }],
      errors: [ { message: redundantPassthroughMessage('a', 'rest') } ],
    },
    // memo等でラップされた関数の引数でも検知される
    {
      code: `const Popover = memo(({ editor, pos, ...rest }) => { use(editor); return <Base {...rest} pos={pos} /> })`,
      errors: [ { message: redundantPassthroughMessage('pos', 'rest') } ],
    },
    // refはkeyと異なりスプレッドで渡せるため対象
    {
      code: `const hoge = ({ ref, ...rest }) => <div {...rest} ref={ref} />`,
      errors: [ { message: redundantPassthroughMessage('ref', 'rest') } ],
    },
    // 属性がスプレッドより前にある場合も検知される
    {
      code: `const hoge = ({ a, ...rest }) => <Foo a={a} {...rest} />`,
      errors: [ { message: redundantPassthroughMessage('a', 'rest') } ],
    },
    // 他の属性が混在していても、そのまま渡し直しているプロパティのみ検知される
    {
      code: `const Fieldset = ({ legend, helpMessage, name, ...rest }) => <Base {...rest} legend={legend} helpMessage={helpMessage} name={\`\${name}_date\`} className="hoge" />`,
      errors: [ { message: redundantPassthroughMessage('legend', 'rest') }, { message: redundantPassthroughMessage('helpMessage', 'rest') } ],
    },
    // 複数プロパティが同時に冗長な場合、それぞれ検知される
    // HINT: 1回のfixパスでは片方のみ修正される(ESLintは1つの報告内の複数範囲の修正を
    // 1つの結合された範囲として扱うため、離れた2箇所を同時に書き換える報告同士が重複と
    // みなされる)。`eslint --fix`は複数パス実行するため実運用では問題にならない
    {
      code: `const hoge = ({ a, b, ...rest }) => <Foo {...rest} a={a} b={b} />`,
      errors: [ { message: redundantPassthroughMessage('a', 'rest') }, { message: redundantPassthroughMessage('b', 'rest') } ],
    },
  ]
})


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

tsRuleTester.run('best-practice-for-rest-parameters (typescript)', rule, {
  valid: [
    // 引数が残余引数の1つだけの場合は、型注釈・ジェネリクスの有無に関わらず名称を問わない
    { code: `const hoge = (...items: string[]) => {}` },
    { code: `function hoge(...items: string[]): void {}` },
    { code: `const hoge = <T,>(...items: T[]) => items` },
    { code: `function hoge<T>(...items: T[]) { return items }` },
    { code: `class Hoge { fuga(...items: unknown[]) {} }` },
    { code: `export const useMergeRefs = <T,>(...refs: Array<MergeableRefType<T>>) => useCallback((node: T | null) => { refs.map((ref) => setRef(ref, node)) }, refs)` },
    // 型・宣言のみの関数も同様に扱う
    { code: `type Fn = (...items: unknown[]) => void` },
    { code: `type Props = { onChange(...items: unknown[]): void }` },
    { code: `declare function hoge(...items: unknown[]): void` },
    { code: `type Ctor = new (...items: any[]) => object` },
    { code: `interface Hoge { (...items: unknown[]): void }` },
    { code: `interface Hoge { fuga(...items: unknown[]): void }` },
    { code: `abstract class Hoge { abstract fuga(...items: unknown[]): void }` },
    { code: `function hoge(...items: string[]): void\nfunction hoge(...items: unknown[]) {}` },
    { code: `class Hoge { constructor(...items: unknown[]) {} }` },
    // valuesは、value属性の複数形として内容を表す名称になりうるため許容する
    { code: `const hoge = (...values: number[]) => values` },
    // 引数が1つだけであれば、残余引数をそのまま別の関数に渡す・要素を参照することも問わない
    { code: `const hoge = (...items: unknown[]) => fuga(...items)` },
    { code: `list.map((...items) => items.length)` },
    { code: `const hoge = (a: string, ...rest: string[]) => {}` },
  ],
  invalid: [
    { code: `const hoge = (a: string, ...args: string[]) => {}`, errors: [ { message: ERROR_REST_NAME } ] },
    { code: `function hoge<T>(a: T, ...items: T[]) {}`, errors: [ { message: ERROR_REST_NAME } ] },
    { code: `type Fn = (a: string, ...args: unknown[]) => void`, errors: [ { message: ERROR_REST_NAME } ] },
    { code: `const hoge = (...[a, b]: [string, number]) => {}`, errors: [ { message: ERROR_REST_NAME } ] },
    { code: `const hoge = ({ a, ...props }: Props) => {}`, errors: [ { message: ERROR_REST_NAME } ] },
    // 引数が残余引数の1つだけでも、props・argsなどの名称は許容しない(汎用的すぎ、種類の異なる引数をまとめている可能性があるため)
    { code: `const hoge = (...props: unknown[]) => {}`, errors: [ { message: errorTooGenericOnlyParameterName('props') } ] },
    { code: `function hoge(...props: unknown[]) {}`, errors: [ { message: errorTooGenericOnlyParameterName('props') } ] },
    { code: `type Fn = (...props: unknown[]) => void`, errors: [ { message: errorTooGenericOnlyParameterName('props') } ] },
    // argsも同様に許容しない
    { code: `const hoge = (...args: unknown[]) => {}`, errors: [ { message: errorTooGenericOnlyParameterName('args') } ] },
    { code: `function hoge(...args: unknown[]) {}`, errors: [ { message: errorTooGenericOnlyParameterName('args') } ] },
    { code: `type Fn = (...args: unknown[]) => void`, errors: [ { message: errorTooGenericOnlyParameterName('args') } ] },
    { code: `class Hoge { constructor(...args: unknown[]) {} }`, errors: [ { message: errorTooGenericOnlyParameterName('args') } ] },
    { code: `list.map((...args) => args.length)`, errors: [ { message: errorTooGenericOnlyParameterName('args') } ] },
    // params・argumentsも同様に許容しない
    { code: `const hoge = (...params: unknown[]) => {}`, errors: [ { message: errorTooGenericOnlyParameterName('params') } ] },
    { code: `type Fn = (...params: unknown[]) => void`, errors: [ { message: errorTooGenericOnlyParameterName('params') } ] },
    { code: `type Fn = (...arguments: unknown[]) => void`, errors: [ { message: errorTooGenericOnlyParameterName('arguments') } ] },
    // 他の引数がある場合のpropsは、これまでどおりの(restを求める)メッセージ
    { code: `const hoge = (a: string, ...props: unknown[]) => {}`, errors: [ { message: ERROR_REST_NAME } ] },
    { code: `type Ctor = new (a: string, ...args: any[]) => object`, errors: [ { message: ERROR_REST_NAME } ] },
    { code: `interface Hoge { fuga(a: string, ...args: unknown[]): void }`, errors: [ { message: ERROR_REST_NAME } ] },
    // TypeScriptのthis引数は引数リストに数えられるため、残余引数の1つだけとは扱わない
    { code: `function hoge(this: Window, ...args: unknown[]) {}`, errors: [ { message: ERROR_REST_NAME } ] },
  ],
})
