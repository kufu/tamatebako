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

tailwindcss の prefix には依存しません。prefix なし(`mt-2`)と、次の形式の prefix が付いたクラス名のいずれも検出対象です。

- `xxx-` 形式(tailwindcss v3): `shr-mt-2`(SmartHR UI)、`tw-mt-2` など
- `xxx:` 形式(tailwindcss v4): `tw:mt-2` など

prefix は「英小文字から始まる、英小文字・数字からなる1語」を想定しています。prefix を特定しないため、次の点に注意してください。

- `md:mt-2` や `hover:mt-2` のように、prefix なしのクラス名に1語の variant が1つだけ付いたものは、`xxx:` 形式の prefix と区別できないため検出されます
  - それ以外の variant 付きのクラス名(`group-hover:mt-2`、`2xl:mt-2`、`dark:md:mt-2`、`[&>*]:mt-2` など)は検出されません
- `item-m-large` のような「1語 + `m-`」の独自のクラス名は、`xxx-` 形式の prefix と区別できないため検出されます
- `scroll-mt-4` などの scroll-margin は外側への余白ではないため、検出対象外です

次のものは検出対象外です。

- `mx-` / `my-` / `ms-` / `me-`
- 負の値(`-mt-2`、`-shr-mt-2`)
- prefix と variant を併用したもの(`md:shr-mt-2`、`tw:md:mt-2`)
- 先頭に付く important 修飾子(`!mt-2`)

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
