# oxlint-config-smarthr

[![npm version](https://badge.fury.io/js/oxlint-config-smarthr.svg)](https://badge.fury.io/js/oxlint-config-smarthr)

SmartHR 全社共通の oxlint 設定です。
React + TypeScript プロジェクトでの利用を想定しています。

## インストール

```sh
pnpm add --dev oxlint # peerDependencies
pnpm add --dev oxlint-config-smarthr
```

## 使い方

`oxlint.config.ts` で設定をインポートし、`extends` に追加してください。

```ts
import { defineConfig } from 'oxlint'
import smarthrConfig from 'oxlint-config-smarthr'

export default defineConfig({
  extends: [smarthrConfig],
  // NOTE: plugins / jsPlugins は extends によって上書きされるため、
  // 共有設定分も含めて必要なプラグインをすべて再宣言する必要があります。
  plugins: ['typescript', 'import', 'react', 'jsx-a11y'],
  jsPlugins: ['eslint-plugin-smarthr'],
  rules: {
    // プロダクト固有のルール
  },
})
```

`oxlint` コマンドで実行可能です。 eslint で使用できる大半のコマンドを利用できます。

```sh
pnpm oxlint
```

## eslint-plugin-smarthr のルールについて

この共有設定は、`eslint-plugin-smarthr` に登録されているルールだけを設定します。

- `jsPlugins` に指定する `eslint-plugin-smarthr` は、この共有設定が依存しているものと同じバージョンを利用してください
  - 登録されているルールの判定には、この共有設定が依存している `eslint-plugin-smarthr` を使います。oxlint が実際に読み込むのは `jsPlugins` に指定されたものです
  - バージョンが異なると、設定されているルールと実際に存在するルールが食い違い、「ルールが見つからない」エラーになることがあります
- プロジェクト側の `rules` で、登録されていないルールを設定するとエラーになります

## Type-aware linting

この共有設定には `options.typeAware` は含まれていません。
TypeScript の型情報を利用するルール（`typescript/dot-notation` など）を有効にするには、追加パッケージをインストールし、設定ファイルを調整してください。

```bash
pnpm add -D oxlint-tsgolint
```

```ts
export default defineConfig({
  extends: [smarthrConfig],
  options: {
    typeAware: true,
  },
  // ...
})
```
