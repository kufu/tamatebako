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

セレクタだけでは表現できない判定（子要素同士の型比較、属性値の内容に応じた分岐など）は、セレクタで対象ノードまで絞り込んだ上でハンドラ内で手動のAST解析を行うハイブリッドな書き方を併用します。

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

## smarthr-ui が公開するルールの登録

smarthr-ui のコンポーネント名・属性・デフォルト値などを前提にしているルールは、smarthr-ui が `smarthr-ui/eslint` として公開しており、本パッケージには同梱していません。本パッケージは、それらを同名のルールとして登録します。smarthr-ui の変更とルールの変更を、smarthr-ui のリリースだけで同時に届けられるようにするための仕組みです。

- **ルールの修正・追加・ドキュメントの更新は smarthr-ui 側で行います**。本パッケージの `rules/` 配下には、案内用の README だけを残しています
- 本パッケージが smarthr-ui について知っているのは、入口（`smarthr-ui/eslint`）と、登録するルール名の一覧（`libs/smarthr-ui-rules.js` の `SMARTHR_UI_RULE_NAMES`）だけです。**smarthr-ui の知識（コンポーネント名・デフォルト値・バージョン間の差分など）を本パッケージに増やさないでください**
  - ルール名の一覧も、smarthr-ui が公開する情報から取得する形に置き換える予定です
  - それまでは、smarthr-ui 側でルールを追加・削除した場合、`SMARTHR_UI_RULE_NAMES` の更新と本パッケージのリリースが必要です
- 利用側の設定（プラグインの指定・ルール名・`eslint-disable` コメント）は、同梱していた頃と変わりません
- 登録するのは、実行ディレクトリ（cwd）から見つかる smarthr-ui が公開しているルールだけです
  - smarthr-ui は、祖先ディレクトリの `node_modules/smarthr-ui`（smarthr-ui 自身の場合は smarthr-ui 自身）から探します
  - smarthr-ui を利用していない、該当のルールを持たない場合、そのルールは存在しません。設定や `eslint-disable` コメントで参照すると「ルールが見つからない」エラーになります
  - smarthr-ui を利用しているのにルールを公開していない（105.3.0 未満）場合は、プラグインの読み込み時にエラーにします。対象のルールによるチェックが、気づかないまま行われなくなることを防ぐためです
    - `peerDependencies` にも `smarthr-ui >=105.3.0` を任意の依存として指定しています（npm では、105.3.0 未満だとインストールの時点でエラーになります）
    - このエラーと `peerDependencies` の指定は、利用側の smarthr-ui の更新が進んだ段階で削除する予定です。削除後は、smarthr-ui を `devDependencies` に移してテストで利用します
  - `eslint-config-smarthr` / `oxlint-config-smarthr` は、登録されているルールだけを有効にします
- `smarthr-ui/eslint` は CommonJS で `{ rules: { '<rule-name>': ルール } }` を export する想定です
- 実装（`create`）と `meta` は、別々に解決します
  - 実装（`create`）は、lint対象のファイルが利用している smarthr-ui のものを使います。ワークスペースごとに smarthr-ui のバージョンが異なるモノレポでも、それぞれのバージョンのルールが使われます。そのファイルが利用している smarthr-ui が該当のルールを公開していない場合は、何も検知しません
  - `meta`（オプションの `schema`、`fixable` など）はルールごとに1つしか持てないため、実行ディレクトリ（cwd）から見つかる smarthr-ui のものを使います
    - ワークスペースごとに異なるバージョンの smarthr-ui を使うモノレポをルートから実行する場合などは、`meta` と実装のバージョンが食い違うことがあります（新しいオプションを指定できない、配下のワークスペースの smarthr-ui だけが公開しているルールが登録されない、など）
    - 食い違っても lint が失敗しないよう、登録するルールは常に `fixable` と `hasSuggestions` を宣言しています（宣言していないルールが修正・提案を報告すると ESLint が例外を投げるため）
  - エラーメッセージ（`meta.messages`）は、実行する実装自身のものを使います。`messageId` での報告（提案を含む）は、その本文に置き換えて報告します。登録されている `meta.messages` に実装が使う `messageId` が無い場合があるためです。そのため、置き換えた報告は lint結果の `messageId` を持ちません
- ESLint の `--cache` が smarthr-ui の更新で無効になるよう、プラグインの `version` に、実行ディレクトリから見つかる smarthr-ui のバージョンを含めています。ワークスペースごとに異なるバージョンを使うモノレポをルートから実行する場合などは、無効にならないことがあります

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
