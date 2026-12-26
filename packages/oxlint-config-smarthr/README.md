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

## smarthr-ui に移行したルールについて

smarthr-ui のコンポーネントを前提にしているルールは、smarthr-ui に移行しました。`eslint-plugin-smarthr` は、同名のルール(`eslint-plugin-smarthr/xxx`)を、移行を案内するためのルールとして残しており、実行されると必ずエラーになります。この共有設定は、移行に気づけるよう、それらのルールを有効にしています。

- smarthr-ui を利用しているプロジェクトでは、smarthr-ui が公開する推奨設定を、この共有設定より**後**に追加してください。案内用のルールも無効になります(前に追加すると、案内用のルールが有効なままになります)。詳細は [smarthr-ui/eslint](https://github.com/kufu/smarthr-ui/tree/master/packages/smarthr-ui/eslint) を参照してください

  ```ts
  import { defineConfig } from 'oxlint'
  import smarthrConfig from 'oxlint-config-smarthr'
  import smarthrUi from 'smarthr-ui/oxlint'

  export default defineConfig({
    extends: [smarthrConfig, smarthrUi],
  })
  ```

- smarthr-ui を利用していないプロジェクトでは、`withoutSmarthrUi` を追加して、案内用のルールを無効にしてください

  ```ts
  import { defineConfig } from 'oxlint'
  import smarthrConfig, { withoutSmarthrUi } from 'oxlint-config-smarthr'

  export default defineConfig({
    extends: [smarthrConfig, withoutSmarthrUi],
  })
  ```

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
