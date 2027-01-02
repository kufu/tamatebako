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
  // NOTE: env は extends では引き継がれないため、共有設定と同じ内容を再宣言する必要があります(詳細は後述)。
  env: {
    builtin: true,
    browser: true,
    commonjs: true,
    es2016: true,
  },
  rules: {
    // プロダクト固有のルール
  },
})
```

### `env` の再宣言について

共有設定が指定している `env`(`browser`・`commonjs`・`es2016`)は、`extends` で取り込んでも利用側の設定には引き継がれません。利用側で `env` を指定しない場合、`builtin` だけが有効な状態になります。

`env` によって判定が変わるルールは、`env` を再宣言しないと意図どおりに検知しません。たとえば `no-implied-eval` は、`browser` が有効でない場合、`setTimeout('alert(1)', 100)` のような文字列の実行を検知しません。

上の例のとおり、共有設定と同じ `env` を利用側の設定にも指定してください(Node.js 向けのコードを含む場合は `node: true` を追加するなど、プロジェクトに合わせて調整してください)。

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
TypeScript の型情報を利用するルール（`typescript/dot-notation`・`typescript/return-await`）を有効にするには、追加パッケージをインストールし、設定ファイルを調整してください。

型情報つきの実行を有効にしていない場合、これらのルールはエラーにならず、実行されないだけです。`eslint-config-smarthr` の `dot-notation`・`no-return-await` に相当する検査を行うには、有効にする必要があります。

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

型情報つきの実行を有効にすると、この共有設定が指定しているルールのほかに、oxlint が既定で有効にしているルール(`correctness` カテゴリ)のうち型情報が必要なものも実行されるようになります。`typescript/no-floating-promises`・`typescript/await-thenable`・`typescript/unbound-method`・`typescript/no-base-to-string`・`typescript/restrict-template-expressions` などが該当し、有効にした時点で新たな検知(既定では warn)が出ることがあります。プロジェクトに合わない場合は、利用側の設定でルールごとに調整してください。
