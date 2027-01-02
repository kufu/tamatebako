# AGENTS.md（oxlint-config-smarthr）

このファイルは `packages/oxlint-config-smarthr` で作業する際のガイドです。リポジトリ全体のルールは[ルートのAGENTS.md](../../AGENTS.md)を参照してください。

`eslint-config-smarthr` と同等のルールセットをoxlint向けに提供するパッケージです。`jsPlugins: ['eslint-plugin-smarthr']` によって `eslint-plugin-smarthr` 自体をoxlint経由で読み込んで実行しています。

## よく使うコマンド

```sh
# 設定が解釈可能かの確認
pnpm test
```

## 型情報つきの実行(`options.typeAware`)

この設定は、型情報つきの実行([oxlint-tsgolint](https://www.npmjs.com/package/oxlint-tsgolint))を標準で有効にしています(`index.js` の `options: { typeAware: true }`)。`oxlint-tsgolint` は必須の `peerDependencies` です。

- 型情報つきの実行を有効にすると、oxlint が既定で有効にするルール(`correctness` カテゴリ)のうち、型情報が必要なものも実行されます。利用側への影響を抑えるため、`index.js` でこれらの重大度をすべて指定し、1つずつ有効にしています([kufu/tamatebako#1880](https://github.com/kufu/tamatebako/issues/1880)。有効にしたものは warn、それ以外は off)
  - 有効にする際は、`eslint-config-smarthr` に対応するルールが無いため、この設定だけを変更します。ほかのルールと同じく、まず warn で導入します
  - これらの指定は、`overrides` ではなくルートの `rules` に書いてください。`extends` で取り込まれた設定の `overrides` は、利用側のルートの `rules` より優先されるため、利用側で調整できなくなります
- **oxlint を更新する際は、既定で有効になる型情報つきのルールが増えていないかを確認し、`index.js` の一覧を見直してください。** `index.js` で指定していないルールは、利用側で自動的に実行されるようになります(既定の重大度は warn)

  ```sh
  # category が correctness、type_aware が true のルールを列挙する
  pnpm exec oxlint --rules -f json | node -e "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log(r.filter(x=>x.category==='correctness'&&x.type_aware).map(x=>x.scope+'/'+x.value).join('\\n'))"
  ```

- `peerDependencies` の `oxlint-tsgolint` の下限は、oxlint が要求する下限(oxlint の `package.json` の `peerDependencies`)に合わせて見直してください
- `peerDependencies` の `oxlint` の下限(1.66.0)は、この設定が指定しているルールがすべて実装されている最小のバージョンです
  - oxlint は 1.58.0 以降、存在しないルールを設定すると、設定の読み込みに失敗します。そのため、新しく実装されたルールを追加する際は、下限の引き上げが必要です
  - もっとも新しいのは `no-implied-eval`(型情報を使わない版)で、1.66.0 から実装されています。1.65.0 以前は、この名前が型情報の必要なルール(`typescript/no-implied-eval`)として解釈され、設定は読み込めますが、検査されません
  - ルールを追加する際は、設定が読み込めるかだけでなく、下限のバージョンで実際に検知するかも確認してください
  - 型情報つきの実行に必要な下限は、これより低いです(1.50.0 以前は、設定の `options` を未知の項目として読み込みに失敗します。1.55.0 以降は、入れ子の設定が受け継いだ `typeAware` を無視します)
- 入れ子の設定が受け継いだ `typeAware` は無視されるため、型情報つきの実行が有効になるのは、ルートの設定がこの共有設定を `extends` している(または `typeAware` を直接指定している)場合だけです。README の「Type-aware linting」に、利用側への案内を書いています

## `env` と `overrides`

oxlint は、`extends` で取り込んだ設定のルートの `env` を、利用側に引き継ぎません。一方、取り込んだ設定の `overrides` は、利用側でも適用されます。そのため、`env` は `index.js` の `overrides`(全ファイルが対象)でも指定しています。

- `env` を変更する際は、`index.js` の `ENV`(ルートと `overrides` の両方で使っている)を変更してください
- `oxlint --print-config` の出力の `env` には、`overrides` の分は反映されません。効いているかは、`env` に依存するルール(`no-implied-eval` など)が実際に検知するかで確認してください
- `overrides` にルール(`rules`)を書かないでください。取り込まれた設定の `overrides` は、利用側のルートの `rules` より優先されるため、利用側で調整できなくなります

## smarthr-ui に移行したルール

smarthr-ui のコンポーネントを前提にしているルールは smarthr-ui に移行しており、`eslint-plugin-smarthr` は同名のルールを「実行されると必ずエラーになる案内用のルール」として残しています。

- この設定は、案内用のルールを有効にしたままにしています。smarthr-ui が公開する推奨設定を取り込んでいないプロジェクトで、対象のルールによるチェックが、気づかないまま行われなくなることを防ぐためです。**これらのルールの指定を削除しないでください**
- smarthr-ui を利用していないプロジェクト向けに、案内用のルールをまとめて無効にする設定（`withoutSmarthrUi`）を公開しています。対象の一覧は、`eslint-plugin-smarthr` が公開している `movedToSmarthrUiRuleNames` から取得しています（案内用のルールを持たないバージョンでは、何も設定しません）
- 案内用のルールを削除する際の手順は、`packages/eslint-plugin-smarthr/AGENTS.md` を参照してください

## `eslint-plugin-smarthr` を更新する場合

- `pnpm install eslint-plugin-smarthr@X.Y.Z` を使い、`package.json` を直接編集しない（lockfileとの不整合でCIが落ちるため）
- `eslint-config-smarthr` 向けの同種の更新と1つのPRにまとめる（どちらも `pnpm-lock.yaml` を変更するため、PRを分けると片方をマージするたびにもう片方へmasterの取り込みが必要になる）
  - それぞれのパッケージのディレクトリで `pnpm install eslint-plugin-smarthr@X.Y.Z` を実行する
  - 新しいルールを追加する場合は、両方の設定に同じ重大度で追加する
  - コミットのタイトルはスコープなしにする（例: `feat: eslint-plugin-smarthrを6.34.0に更新`）。release-pleaseはパッケージのパス単位でリリースを判定するため、1つのコミットでも両パッケージがそれぞれリリースされる
- release直後はnpmレジストリへの反映に数分のタイムラグが生じることがあります。`pnpm install` が `ERR_PNPM_NO_MATCHING_VERSION` で失敗した場合、GitHub Actionsのpublishジョブ自体は成功していることが多いため、`curl -s https://registry.npmjs.org/eslint-plugin-smarthr` でレジストリの実際の状態を直接確認し、反映を待ってから再試行してください（ローカルの `safe-chain` という供給網セキュリティツールが「公開直後のバージョンを一定期間抑制する」ポリシーを持っている場合は `--safe-chain-skip-minimum-package-age` を付与します）
  - レジストリにバージョンが表示されていても、tarballの配信が始まっておらず `ERR_PNPM_TARBALL_SIBLING_FETCH_FAILED`（HTTP 404）で失敗することがあります。この場合は `curl -sI https://registry.npmjs.org/eslint-plugin-smarthr/-/eslint-plugin-smarthr-X.Y.Z.tgz` が200を返すようになるまで待ってから再試行してください
