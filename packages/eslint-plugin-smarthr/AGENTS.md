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

## smarthr-ui に移行したルール

smarthr-ui のコンポーネント名・属性・デフォルト値などを前提にしているルールは、smarthr-ui に移行しました。smarthr-ui が `smarthr-ui/eslint` として、ルールと推奨設定を公開しています。利用側は、その推奨設定を自身の設定に取り込み、`smarthr-ui/<rule-name>` という名前のルールとして利用します。

- **本パッケージは、これらのルールに関与しません**。ルールの修正・追加・重大度の変更・ドキュメントの更新は、smarthr-ui 側で行います
  - smarthr-ui を探して読み込むこともしません。**smarthr-ui の知識（コンポーネント名・デフォルト値・バージョン間の差分など）を本パッケージに増やさないでください**
- 移行したルールと同名の `smarthr/<rule-name>` を、移行を案内するためのルールとして残しています（`libs/moved-to-smarthr-ui-rules.js`）
  - 実行されると、必ずエラーを報告します
  - `rules/` 配下には、案内用の README だけを残しています（過去のバージョンのエラーメッセージのリンク先が切れないようにするため）
  - `eslint-config-smarthr` / `oxlint-config-smarthr` は、これらのルールを有効にしたままにしています。smarthr-ui が公開する推奨設定を取り込んでいないプロジェクトで、対象のルールによるチェックが、気づかないまま行われなくなることを防ぐためです。smarthr-ui が公開する推奨設定は、これらのルールを無効にします
  - smarthr-ui を利用していないプロジェクト向けに、`eslint-config-smarthr` / `oxlint-config-smarthr` が、これらのルールをまとめて無効にする設定（`withoutSmarthrUi`）を公開しています。一覧は、本パッケージが `movedToSmarthrUiRuleNames` として公開しているものを使っています
  - smarthr-ui 側でルールが追加されても、案内するルールの一覧（`MOVED_TO_SMARTHR_UI_RULE_NAMES`）を更新する必要はありません
- 移行を案内するためのルールは、利用側の移行が進んだ段階で削除する予定です。**削除する際は、先に smarthr-ui が公開する推奨設定から、これらのルールを無効にする指定を削除し、その smarthr-ui が利用側に行き渡ってから、本パッケージのルールを削除してください**
  - oxlint は、プラグインに存在しないルールを設定すると、無効（`off`）の指定でも設定の読み込みに失敗します。順序が逆になると、利用側の lint が実行できなくなります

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
