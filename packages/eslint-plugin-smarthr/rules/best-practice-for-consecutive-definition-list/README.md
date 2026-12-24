# smarthr/best-practice-for-consecutive-definition-list

> [!IMPORTANT]
> このルールは smarthr-ui に移行しました。最新のドキュメントは [smarthr-ui の README](https://github.com/kufu/smarthr-ui/tree/master/packages/smarthr-ui/eslint/rules/best-practice-for-consecutive-definition-list) を参照してください。
>
> このディレクトリにあるルールは、`smarthr-ui/eslint` を公開していないバージョンの smarthr-ui を利用しているプロダクト向けに同梱しているコピーです。ルール・この README ともに、今後更新する予定はありません。

同階層に `DefinitionList` が連続して配置されている場合に警告するルールです。

`DefinitionList` コンポーネントが同じ親要素の直下に連続して配置されている場合、多くのケースで誤った使い方をしている可能性があります。

`DefinitionListItem` の `maxColumns` prop を使用することで、1つの `DefinitionList` 内で異なるカラム数を混在させることができます。

## rules

```js
{
  rules: {
    'smarthr/best-practice-for-consecutive-definition-list': 'error', // 'warn', 'off'
  },
}
```

## ❌ Incorrect

```tsx
<DefinitionList>
  <DefinitionListItem term="項目1">内容1</DefinitionListItem>
</DefinitionList>
<DefinitionList>
  <DefinitionListItem term="項目2">内容2</DefinitionListItem>
  <DefinitionListItem term="項目3">内容3</DefinitionListItem>
</DefinitionList>
```

## ✅ Correct

```tsx
// 1つのDefinitionListにまとめる
<DefinitionList>
  <DefinitionListItem term="項目1">内容1</DefinitionListItem>
  <DefinitionListItem term="項目2">内容2</DefinitionListItem>
  <DefinitionListItem term="項目3">内容3</DefinitionListItem>
</DefinitionList>
```

```tsx
// maxColumns を使用してカラム数を指定
<DefinitionList>
  <DefinitionListItem maxColumns={1} term="項目1">内容1</DefinitionListItem>
  <DefinitionListItem maxColumns={2} term="項目2">内容2</DefinitionListItem>
  <DefinitionListItem maxColumns={2} term="項目3">内容3</DefinitionListItem>
</DefinitionList>
```

```tsx
// 意味的に異なるグループを表現する場合は、間に別の要素を挿入
<DefinitionList>
  <DefinitionListItem term="基本情報">...</DefinitionListItem>
</DefinitionList>

<h2>詳細情報</h2>

<DefinitionList>
  <DefinitionListItem term="詳細項目">...</DefinitionListItem>
</DefinitionList>
```

## autofix

このルールは自動修正に対応していません。

## 参考

- [DefinitionListItem - maxColumns](https://github.com/kufu/smarthr-ui/blob/master/packages/smarthr-ui/src/components/DefinitionList/DefinitionListItem.tsx)
- [Storybook - DefinitionListItem MaxColumns](https://github.com/kufu/smarthr-ui/blob/master/packages/smarthr-ui/src/components/DefinitionList/stories/DefinitionListItem.stories.tsx)
