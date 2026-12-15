# best-practice-for-tailwind-prohibit-root-margin

tailwindcss を使用したコンポーネントのルート要素に外側の余白（margin）を設定することを禁止します。

## ルールの目的

コンポーネントは、それ自体が外側に余白を持つべきではありません。外側の余白の制御は、コンポーネントを使用する側の責任とすべきです。

これにより、以下のメリットがあります。

- コンポーネントの再利用性が向上します
- レイアウトの一貫性が保たれます
- コンポーネント間の余白の調整が容易になります

## 対象となるクラス名

以下のパターンのクラス名が検出対象となります。

- `m-`
- `mt-`
- `mr-`
- `mb-`
- `ml-`

tailwindcss の prefix には依存しません。prefix なし(`mt-2`)、SmartHR UI の prefix(`shr-mt-2`)、その他の prefix(`tw-mt-2`)のいずれも検出対象です。

- prefix は「英小文字から始まる、英小文字・数字からなる1語 + ハイフン」(`shr-`、`tw-` など)を想定しています
- 値は tailwindcss の余白として解釈できる形式のみを対象とします
  - 数値(`mt-4`、`mt-0.5`)
  - 任意の値(`mt-[10px]`、`mt-(--foo)`)
  - キーワード(`mt-auto`、`mt-px`、`mt-em`)

以下は検出対象外です。

- `scroll-mt-4` などの scroll-margin
- `item-m-large` のような、値が上記の形式に当てはまらないクラス名
- `max-w-`、`min-h-`、`mix-blend-` など、余白以外のクラス名

## NG例

```jsx
const Button = () => {
  return <button className="shr-m-4">Click me</button>
}

const Card = () => {
  return (
    <div className="shr-mt-4">
      <p>Content</p>
    </div>
  )
}

// prefix なし、ほかの prefix でも同様
const Box = () => <div className="mt-4">Content</div>
const Label = () => <span className="tw-ml-2">Content</span>
```

## OK例

```jsx
const Button = ({ className }) => {
  return <button className={className}>Click me</button>
}

const Card = () => {
  return (
    <div>
      <p>Content</p>
    </div>
  )
}

// 使用する側で余白を制御
const Page = () => {
  return (
    <div>
      <Button className="shr-m-4" />
      <div className="shr-mt-4">
        <Card />
      </div>
    </div>
  )
}
```

## オプション

このルールにはオプションはありません。
