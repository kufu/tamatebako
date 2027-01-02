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

無効にした場合、型情報が必要なルール(`typescript/dot-notation`・`typescript/return-await` や、後述の oxlint が既定で有効にするルール)は、エラーにならず、実行されないだけになります。`oxlint-tsgolint` が無くても、lint は失敗しません。

### oxlint が既定で有効にするルールについて

型情報つきの実行を有効にすると、oxlint が既定で有効にしているルール(`correctness` カテゴリ)のうち、型情報が必要なもの(15個)も実行されるようになります。

この共有設定は、これらをすべて、oxlint の既定と同じ warn で有効にしています([kufu/tamatebako#1880](https://github.com/kufu/tamatebako/issues/1880))。問題が無ければ、error に変更する予定です。

- warn は、lint を失敗させません。ただし、`--deny-warnings` や `--max-warnings 0` を付けて実行している場合は、検知があると lint が失敗します
- 意図した実装が検知される場合は、その箇所に理由を書いて `oxlint-disable` してください
- 重大度を変える場合は、利用側の設定のルートの `rules` で指定してください(後述の「検知が多い場合」を参照)

#### ルールごとの検知の内容と直し方

| ルール                                                                       | 検知する内容                                                                                                               |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `typescript/no-floating-promises`                                            | 結果を待っていない Promise(`await`・`return`・`.catch()` などが無い呼び出し)                                               |
| `typescript/no-base-to-string`<br>`typescript/restrict-template-expressions` | 文字列にすると `[object Object]` になりうる値の、`toString()`・文字列の連結・テンプレート文字列での利用                    |
| `typescript/await-thenable`                                                  | Promise(thenable)ではない値への `await`                                                                                    |
| `typescript/no-misused-spread`                                               | 展開すると意図しない結果になりうる値(クラスのインスタンス・関数・Promise・文字列など)のスプレッド構文での展開              |
| `typescript/unbound-method`                                                  | メソッドを、オブジェクトから切り離して参照している箇所(分割代入・変数への代入など)。呼び出したときに `this` が失われるため |
| `typescript/no-useless-default-assignment`                                   | 使われることが無い既定値(型のうえで `undefined` にならない引数・分割代入の既定値)                                          |
| `typescript/no-implied-eval`                                                 | `setTimeout`・`setInterval` などに、文字列でコードを渡している箇所                                                         |
| `typescript/no-array-delete`                                                 | 配列の要素に対する `delete`(`delete arr[0]`)。要素が消えずに空きができる                                                   |
| `typescript/no-duplicate-type-constituents`                                  | union・intersection の中の、重複した型(`string \| string`)                                                                 |
| `typescript/no-for-in-array`                                                 | 配列に対する `for...in`。添字が文字列になり、継承したプロパティも列挙される                                                |
| `typescript/no-meaningless-void-operator`                                    | 値を返さない式に対する `void`(`void noop()`)                                                                               |
| `typescript/no-redundant-type-constituents`                                  | union・intersection の中の、意味を持たない型(`string \| any` など)                                                         |
| `typescript/no-unsafe-unary-minus`                                           | 数値・bigint 以外に対する単項マイナス(`-'a'`)                                                                              |
| `typescript/require-array-sort-compare`                                      | 比較関数を渡していない `sort()`。要素が文字列として比較される                                                              |

検知が出やすいルールの、直し方と注意点です。

- `typescript/no-floating-promises`
  - 待つ必要がある場合は、`await` を付けるか、`.catch()` などで失敗を処理してください
  - 意図して待たない場合は、その箇所に理由を書いて `oxlint-disable` してください。`void` を付ける書き方は、この共有設定が有効にしている `no-void` に検知されます
  - `ReactNode` の配列に対する `splice` など、戻り値を使わない配列の操作が検知されることがあります(React 19 の型では、`ReactNode` が Promise を含むため、「Promise の配列を放置している」と判定されます)。誤検知のため、`oxlint-disable` してください
- `typescript/no-base-to-string`・`typescript/restrict-template-expressions`
  - 文字列にする前に、文字列・数値であることを型で保証してください(型を絞り込む、文字列にする処理を明示する、など)
  - Tailwind CSS の plugin の `theme()` は、戻り値の型が広いために検知されます。型引数で解消できます(`theme<string>('colors.white')`)
- `typescript/await-thenable`
  - `await` を外してください
  - テストの `await act(() => { … })`(同期のコールバック)は、例外です。`await` を外すと実行時の動きが変わる(`await` した場合は、次のタスクまで待ち、予約された更新を処理する)ため、`await` は外さず、コールバックを `async` にしてください(`await act(async () => { … })`)
- `typescript/unbound-method`
  - フックの戻り値の分割代入(`const { formatDate } = useDateFormat()` など)が、`this` を使わない関数であっても検知されます。戻り値の型が、メソッドの記法(`f(): void`)で書かれている場合です
  - 自前の型は、`this` を使わない関数を、関数のプロパティの記法で書いてください(`f: () => void`)
  - 公開している型がメソッドの記法の場合は、記法を変えずに `this: void` を明示してください(`f(this: void): void`)。関数のプロパティの記法に変えると、引数の型の比較が厳密になり、利用側のコードが型エラーになることがあります
  - 外部の型定義がメソッドの記法の場合は、切り離さずに `obj.f(…)` の形で呼んでください
- `typescript/no-useless-default-assignment`
  - **`tsconfig.json` で `strictNullChecks`(`strict`)が無効のプロジェクトでは、違反の有無にかかわらず、すべてのファイルで「This rule requires the `strictNullChecks` compiler option to be turned on to function correctly.」が検知されます**
  - 該当するプロジェクトでは、`strict`(または `strictNullChecks`)を有効にするか、利用側の設定でこのルールを無効にしてください

    ```ts
    export default defineConfig({
      extends: [smarthrConfig],
      rules: {
        // tsconfig で strictNullChecks が無効のため
        'typescript/no-useless-default-assignment': 'off',
      },
      // ...
    })
    ```

- `typescript/no-implied-eval`
  - 型情報を使わない `no-implied-eval`(この共有設定では error)とは別のルールで、両方が実行されます。`setTimeout('alert(1)', 100)` のような文字列リテラルは、両方に検知されます
  - 型情報を使う版は、型から文字列と分かる値(`string` 型の引数・関数の戻り値など)を渡している箇所も検知します。関数を渡す形に直してください

#### 検知が多い場合

検知が多く、すぐに対応できない場合は、利用側の設定のルートの `rules` で、ルールごとに一時的に無効にし、対応できたものから指定を削除してください。共有設定より厳しくする(error にする)場合も、同じ場所で指定します。

```ts
export default defineConfig({
  extends: [smarthrConfig],
  rules: {
    // TODO: 検知に対応したら、指定を削除する
    'typescript/unbound-method': 'off',
    'typescript/await-thenable': 'off',
    // 対応が済んだルールは、error にして戻りを防ぐこともできる
    'typescript/no-floating-promises': 'error',
  },
  // ...
})
```
