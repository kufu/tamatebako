# AGENTS.md（eslint-plugin-smarthr）

このファイルは `packages/eslint-plugin-smarthr` で作業する際のガイドです。リポジトリ全体のルールは[ルートのAGENTS.md](../../AGENTS.md)を参照してください。

## よく使うコマンド

```sh
# 全ルールのテスト（Jest + RuleTester）
pnpm jest

# 単一ルールのみテスト
pnpm jest test/<rule-name>.js
```

## ルール構造

### ファイル構成

1ルールにつき以下の3点セットで構成します。

```
rules/<rule-name>/
├── index.js      # ルール実装
└── README.md     # ユーザー向けドキュメント（チェック内容・❌/✅サンプル）
test/<rule-name>.js  # RuleTesterによるテスト
```

ルート `index.js` は `rules/` 配下を自動スキャンして登録するため、新規ルール追加時にルート側へ登録作業は不要です。

### 実装スタイル

esquery のセレクタ文字列を `create()` が返すオブジェクトのキーにする宣言的なスタイルが基本です。

```js
return {
  'JSXOpeningElement[name.name=/Button$/] > JSXAttribute[name.name="disabled"]': (node) => { ... },
}
```

セレクタだけでは表現できない判定（子要素同士の型比較、属性値の内容に応じた分岐など）は、セレクタで対象ノードまで絞り込んだ上でハンドラ内で手動のAST解析を行うハイブリッドな書き方を併用します（`best-practice-for-layouts`、`a11y-trigger-has-button` が実例）。

### メッセージ規約

エラーメッセージの末尾に、ルール自身のGitHub上のパスへのリンクを付与する `DETAIL_LINK_MESSAGE` パターンで統一します。

```js
const DETAIL_LINK_MESSAGE = `
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/<rule-name>`
```

### 命名規則

- **`a11y-*`** — アクセシビリティ関連
- **`best-practice-for-*`** — プログラミング的な一般ベストプラクティス（コードの書き方そのものに関する指摘。対応しなくても緊急の問題は起きないもの）
- **`design-system-guideline-*`** — [smarthr.design](https://smarthr.design/) のデザインシステムに準拠させるための指摘（ガイドラインとして明文化されているもの、および違反するとUI上の崩れ・見た目の不具合が起きるもの）
- **`require-*`** / **`prohibit-*`** — 特定の構文・importの強制/禁止

新しいルールを追加する際、コードの書き方に関する問題なのか、UIに影響する問題なのかで `best-practice-for-*` と `design-system-guideline-*` のどちらに属するか判断してください。違反するとUI上の崩れが起きる場合は、smarthr.designに文章として明文化されていなくても `design-system-guideline-*` にします（例: `design-system-guideline-table-in-panel`）。

### オプション

`meta.schema`（`SCHEMA`）は多くのルールで空配列です。設定可能にする場合も、対象コンポーネント名の正規表現を拡張できる `additionalXxxRegex` のような命名にする慣習があります（例: `additionalInteractiveComponentRegex`）。

## 他リポジトリとの連携

`eslint-plugin-smarthr` は smarthr-ui のデフォルトprops・バージョン間の破壊的変更を独自に保持しており、smarthr-ui側の変更に自動では追従しません。smarthr-ui側で以下に該当する変更があったことに気づいた場合、本パッケージ側の対応漏れがないか確認してください。

- **公開コンポーネントのデフォルト値（デフォルトprops）の変更** → `best-practice-for-default-props` ルールの `DEFAULT_PROPS` 定義を更新する（乖離すると誤ったfix提案をしてしまう）
- **破壊的変更（コンポーネント名・propsのリネーム等）** → `autofixer-smarthr-ui-migration` ルールに新しいバージョン移行ルール（`rules/autofixer-smarthr-ui-migration/versions/vXX-to-vYY/`）を追加する

### smarthr-ui が公開するルールの取り込み

smarthr-ui に依存するルール（`libs/smarthr-ui-rules.js` の `SMARTHR_UI_RULE_NAMES`）は、lint対象のファイルが利用している smarthr-ui が `smarthr-ui/eslint` で同名のルールを公開していれば、そちらを実体として使います。smarthr-ui の変更とルールの変更を、smarthr-ui のリリースだけで同時に届けられるようにするための仕組みです。

- 利用側の設定（プラグインの指定・ルール名・`eslint-disable` コメント）は変わりません
- smarthr-ui はlint対象のファイルごとに、祖先ディレクトリの `node_modules/smarthr-ui`（smarthr-ui 自身のファイルの場合は smarthr-ui 自身）から探します。ワークスペースごとに smarthr-ui のバージョンが異なるモノレポでも、それぞれのバージョンのルールが使われます
- smarthr-ui がルールを公開していない（古いバージョン・未使用）場合や、該当のルールを持たない場合は、本パッケージに同梱しているルールを使います
- `smarthr-ui/eslint` は CommonJS で `{ rules: { '<rule-name>': ルール } }` を export する想定です
- 同期されるのは、ルールの実装（`create`）と `meta`（オプションの `schema`、`fixable`、`messages` など）です。ルール名は本パッケージのものを使うため、**ルールの新規追加は、本パッケージ側の変更・リリースも必要**です
  - 実装（`create`）は、lint対象のファイルが利用している smarthr-ui のものを使います
  - `meta` はルールごとに1つしか持てないため、実行ディレクトリ（cwd）から見つかる smarthr-ui のものを使います。見つからない場合は、本パッケージに同梱しているルールの `meta` を使います
    - ワークスペースごとに異なるバージョンの smarthr-ui を使うモノレポをルートから実行する場合などは、`meta` と実装のバージョンが食い違うことがあります（新しいオプションを指定できない、など）
    - 食い違っても lint が失敗しないよう、対象のルールは常に `fixable` と `hasSuggestions` を宣言しています（宣言していないルールが修正・提案を報告すると ESLint が例外を投げるため）
  - エラーメッセージ（`meta.messages`）は、実行する実装自身のものを使います。`messageId` での報告（提案を含む）は、その本文に置き換えて報告します。`meta` と実装を別々に解決するため、登録されている `meta.messages` に実装が使う `messageId` が無い場合があるためです。そのため、置き換えた報告は lint結果の `messageId` を持ちません
- ESLint の `--cache` が smarthr-ui の更新で無効になるよう、プラグインの `version` に、実行ディレクトリから見つかる smarthr-ui のバージョンを含めています。ワークスペースごとに異なるバージョンを使うモノレポをルートから実行する場合などは、無効にならないことがあります
- 対象のルールを追加・削除する場合は `SMARTHR_UI_RULE_NAMES` を更新してください。対象外のルールは、smarthr-ui が同名のルールを公開していても差し替えられません

## 新規ルール・既存ルール変更時の実プロダクトでの検証

ルールを追加・変更した際は、実際のプロダクトのコードベースに適用して誤検知やカバレッジを確認すると信頼性が高まります。

1. 検証対象（smarthr-ui、各プロダクトのフロントエンドリポジトリ等）のローカルチェックアウトで検証用ブランチを作成する
2. ローカルの `eslint-plugin-smarthr` をリンクする
   ```sh
   pnpm add -D <検証対象からの相対パス>/tamatebako/packages/eslint-plugin-smarthr
   ```
   pnpmワークスペースのルートでないディレクトリから実行すると `ERR_PNPM_ADDING_TO_ROOT` で止まることがあり、その場合は `-w` を付けてワークスペースルートに追加する
3. 検証対象のlint設定にルールを有効化する
   - Flat config（ESLint）で、検証対象が既に `eslint-config-smarthr` 経由で `smarthr` という名前のプラグインを登録している場合、名前が衝突するため別名（`smarthr-local` 等）でプラグインを登録し、個別ルールをその名前空間で有効化する
   - `oxlint-config-smarthr` 経由（`jsPlugins: ['eslint-plugin-smarthr']`）で読み込まれている場合は、oxlint設定の `rules` にルール名をそのまま追加するだけでよい
4. まずスクラッチファイルで既知の違反パターンを書いて、ルールが実際に発火することを確認してから、対象のソースツリー全体に対してlintを実行する（配線ミスで「0件検出」になっているのを「誤検知なしの正常な結果」と誤認しないため）
5. 検証用の変更（依存追加・config変更）をすべて元に戻し、`package.json`/lockfileの差分も `git checkout --` で破棄し、検証用ブランチを削除する
