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

### `env`(実行環境)について

この共有設定は、ブラウザ向けのコードを前提に、`env` として `browser`・`commonjs`・`es2016` を指定しています。利用側の設定で `env` を再宣言する必要はありません。

- `env` は、ブラウザなどの実行環境が提供するグローバル変数を、ルールに知らせるための指定です。たとえば `no-implied-eval` は、`browser` が有効な場合に、`setTimeout('alert(1)', 100)` のような文字列の実行を検知します
- Node.js 向けのコードを含む場合など、別の実行環境が必要な場合は、利用側の設定の `env` に追加してください(例: `env: { node: true }`)
- 共有設定の `env` を無効にする場合は、利用側の設定の `overrides` で指定してください(例: `overrides: [{ files: ['**/*'], env: { browser: false } }]`)。共有設定は `env` を `overrides` で指定しているため、利用側のルートの `env` では無効にできません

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

この共有設定は、TypeScript の型情報を利用するルールを実行する「型情報つきの実行」(`options.typeAware`)を、標準で有効にしています。利用側の設定で `options.typeAware` を指定する必要はありません。

型情報つきの実行によって、次のルールが実行されます。`eslint-config-smarthr` の `dot-notation`・`no-return-await` に相当する検査です。

- `typescript/dot-notation`
- `typescript/return-await`(`no-return-await` が検知する箇所に加えて、try の中で await せずに Promise を return している箇所も検知します)

ファイルごとに、最寄りの `tsconfig.json` が使われます。`tsconfig.json` に特別な設定は必要ありません。

### 設定ファイルを複数置いている場合(入れ子の設定)

`options.typeAware` は、**oxlint を実行するルートの設定**でだけ有効になる項目です。サブディレクトリに置いた設定(入れ子の設定)がこの共有設定を `extends` していても、そこから受け継いだ `typeAware` は無視されます。

- ルートの設定がこの共有設定を `extends` している場合は、対応は不要です
- サブディレクトリの設定だけがこの共有設定を `extends` していて、リポジトリのルートから oxlint を実行している場合は、ルートの設定で `options: { typeAware: true }` を指定してください。指定しない場合、型情報が必要なルールは、エラーにならず、実行されないだけになります

### `oxlint-tsgolint` について

型情報つきの実行には、[oxlint-tsgolint](https://www.npmjs.com/package/oxlint-tsgolint) が必要です。この共有設定の `peerDependencies` に指定しているため、pnpm・npm では自動でインストールされます。

- yarn(v1)など、`peerDependencies` を自動でインストールしないパッケージマネージャーでは、`oxlint-tsgolint` を `devDependencies` に追加してください
- oxlint は、`tsgolint` の実行ファイルを、oxlint を実行したディレクトリから上位のディレクトリに向かって `node_modules/.bin` の中から探します。見つからない場合、`Failed to find type-aware linter executable` と表示され、lint が失敗します
- 配布されている実行ファイルは、macOS・Linux・Windows の x64・arm64 向けです。このうち Linux の x64 向けの実行ファイルは、glibc に動的リンクされており、glibc 2.34 以上を必要とします(`oxlint-tsgolint` 7.1.2000 で確認)。次の環境では `tsgolint` を起動できず、lint が失敗します
  - glibc が 2.34 より古い Linux の x64(RHEL 8、Ubuntu 20.04、Debian 11 など)
  - musl を利用する Linux の x64(Alpine Linux など)
  - Linux の arm64 向けの実行ファイルは静的リンクのため、glibc のバージョンや musl の影響を受けません
  - 該当する環境(CI や Docker のイメージを含む)では、後述の方法で型情報つきの実行を無効にしてください

### 型情報つきの実行を無効にする

型情報つきの実行を利用できない環境では、利用側の設定で無効にできます。

```ts
export default defineConfig({
  extends: [smarthrConfig],
  options: {
    typeAware: false,
  },
  // ...
})
```

無効にした場合、型情報が必要なルール(`typescript/dot-notation`・`typescript/return-await` や、後述の warn で有効にしているルール)は、エラーにならず、実行されないだけになります。`oxlint-tsgolint` が無くても、lint は失敗しません。

### oxlint が既定で有効にするルールについて

型情報つきの実行を有効にすると、oxlint が既定で有効にしているルール(`correctness` カテゴリ)のうち、型情報が必要なもの(`typescript/no-floating-promises`・`typescript/await-thenable`・`typescript/unbound-method` など)も実行されるようになります。

この共有設定では、利用側への影響を抑えるため、これらのルールの重大度をすべて指定し、[kufu/tamatebako#1880](https://github.com/kufu/tamatebako/issues/1880) で1つずつ有効にしています。

- warn で有効にしているルール: `typescript/no-array-delete`・`typescript/no-duplicate-type-constituents`・`typescript/no-for-in-array`・`typescript/no-meaningless-void-operator`・`typescript/no-redundant-type-constituents`・`typescript/no-unsafe-unary-minus`・`typescript/require-array-sort-compare`
- それ以外のルール(`typescript/no-floating-promises`・`typescript/await-thenable`・`typescript/unbound-method` など)は、まだ無効にしています(対象のルールは `index.js` を参照)

無効にしているルールを先に有効にしたい場合や、重大度を変えたい場合は、利用側の設定の `rules` で指定してください。

```ts
export default defineConfig({
  extends: [smarthrConfig],
  rules: {
    'typescript/no-floating-promises': 'error',
  },
  // ...
})
```
