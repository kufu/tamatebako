# AGENTS.md（eslint-config-smarthr）

このファイルは `packages/eslint-config-smarthr` で作業する際のガイドです。リポジトリ全体のルールは[ルートのAGENTS.md](../../AGENTS.md)を参照してください。

`eslint-plugin-smarthr` を含む、プロダクトが導入するESLint設定一式を提供するパッケージです。

## よく使うコマンド

```sh
# スナップショットテスト（Vitest）
pnpm test

# スナップショット更新（依存更新などで期待値が変わった場合）
pnpm vitest run -u
```

## smarthr-ui に移行したルール

smarthr-ui のコンポーネントを前提にしているルールは smarthr-ui に移行しており、`eslint-plugin-smarthr` は同名のルールを「実行されると必ずエラーになる案内用のルール」として残しています。

- この設定は、案内用のルールを有効にしたままにしています。smarthr-ui が公開する推奨設定を取り込んでいないプロジェクトで、対象のルールによるチェックが、気づかないまま行われなくなることを防ぐためです。**これらのルールの指定を削除しないでください**
- smarthr-ui を利用していないプロジェクト向けに、案内用のルールをまとめて無効にする設定（`withoutSmarthrUi`）を公開しています。対象の一覧は、`eslint-plugin-smarthr` が公開している `movedToSmarthrUiRuleNames` から取得しています（案内用のルールを持たないバージョンでは、何も設定しません）
- 案内用のルールを削除する際の手順は、`packages/eslint-plugin-smarthr/AGENTS.md` を参照してください

## `eslint-plugin-smarthr` を更新する場合

- `pnpm install eslint-plugin-smarthr@X.Y.Z` を使い、`package.json` を直接編集しない（lockfileとの不整合でCIが落ちるため）
- `oxlint-config-smarthr` 向けの同種の更新と1つのPRにまとめる（どちらも `pnpm-lock.yaml` を変更するため、PRを分けると片方をマージするたびにもう片方へmasterの取り込みが必要になる）
  - それぞれのパッケージのディレクトリで `pnpm install eslint-plugin-smarthr@X.Y.Z` を実行する
  - 新しいルールを追加する場合は、両方の設定に同じ重大度で追加する
  - コミットのタイトルはスコープなしにする（例: `feat: eslint-plugin-smarthrを6.34.0に更新`）。release-pleaseはパッケージのパス単位でリリースを判定するため、1つのコミットでも両パッケージがそれぞれリリースされる
- release直後はnpmレジストリへの反映に数分のタイムラグが生じることがあります。`pnpm install` が `ERR_PNPM_NO_MATCHING_VERSION` で失敗した場合、GitHub Actionsのpublishジョブ自体は成功していることが多いため、`curl -s https://registry.npmjs.org/eslint-plugin-smarthr` でレジストリの実際の状態を直接確認し、反映を待ってから再試行してください（ローカルの `safe-chain` という供給網セキュリティツールが「公開直後のバージョンを一定期間抑制する」ポリシーを持っている場合は `--safe-chain-skip-minimum-package-age` を付与します）
  - レジストリにバージョンが表示されていても、tarballの配信が始まっておらず `ERR_PNPM_TARBALL_SIBLING_FETCH_FAILED`（HTTP 404）で失敗することがあります。この場合は `curl -sI https://registry.npmjs.org/eslint-plugin-smarthr/-/eslint-plugin-smarthr-X.Y.Z.tgz` が200を返すようになるまで待ってから再試行してください
- 更新後は `pnpm test` を実行し、スナップショットに差分が出ないか確認する（新規ルール追加を伴う更新でなければ通常は差分なし）
