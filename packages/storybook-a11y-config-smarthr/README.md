# storybook-a11y-config-smarthr

Storybookで描画したHTMLに対する、アクセシビリティの自動検査（[axe](https://github.com/dequelabs/axe-core)）の共通設定です。

## なぜこのパッケージが必要か

ESLintなどの静的解析は、ソースコードの記述から問題を推測します。コンポーネントを組み合わせた結果、最終的にどのようなHTMLが出力されるかまでは判定できません。

Storybookで描画したHTMLを検査すると、次のような問題を検知できます。

- 入力要素にラベルが紐づいていない
- 文字と背景のコントラスト比が不足している
- 要素に指定できないARIA属性を指定している
- `role` の親子関係が正しくない

検査自体は [`@storybook/addon-a11y`](https://storybook.js.org/docs/writing-tests/accessibility-testing) と [`@storybook/addon-vitest`](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon) が行います。このパッケージは、プロダクト間で判定基準を揃えるための設定を提供します。

## 判定基準

WCAG 2.0・2.1 の達成基準 A・AA に対応するルールだけを検査します。

達成基準に対応しない、axeの `best-practice` のルール（ランドマークの重複など）は対象外です。

## インストール

```bash
pnpm add -D storybook-a11y-config-smarthr @storybook/addon-a11y @storybook/addon-vitest vitest @vitest/browser-playwright playwright
pnpm exec playwright install chromium-headless-shell
```

## 設定

### 1. アドオンを追加する

```typescript
// .storybook/main.ts
export default {
  addons: ['@storybook/addon-a11y', '@storybook/addon-vitest'],
}
```

### 2. 判定基準を設定する

```typescript
// .storybook/preview.ts
import { createA11yParameters } from 'storybook-a11y-config-smarthr'

export default {
  parameters: {
    a11y: createA11yParameters(),
  },
}
```

### 3. Vitestでストーリーを実行する設定を追加する

```typescript
// vitest.storybook.config.ts
import path from 'node:path'

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
  test: {
    name: 'storybook',
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({}),
      instances: [{ browser: 'chromium' }],
    },
  },
})
```

```bash
pnpm exec vitest run --config vitest.storybook.config.ts
```

すべてのストーリーを実際のブラウザで描画し、描画が終わった時点のHTMLを検査します。ストーリーに `play` がある場合は、`play` の完了後に検査します。

## 既存のプロダクトに導入する

既存のプロダクトに導入すると、多くの場合は最初から違反が見つかります。全体はエラーのままにし、違反が残っているストーリーだけを個別に警告にします。こうすると、導入した時点から、新しい違反の混入を防げます。

### 1. 全体をエラーとして導入する

`createA11yParameters()` は、違反をエラーとして扱います（`test: 'error'`）。違反があるストーリーは、テストが失敗します。

### 2. 違反が残っているストーリーを、個別に警告にする

テストを実行し、失敗したストーリーに `test: 'todo'` を指定します。警告にしたストーリーは、違反があってもテストは失敗しません。違反の内容は、Storybookの「Accessibility」パネルで確認できます。

あとで解消できるよう、残っている違反をコメントに書いてください。

```typescript
// Button.stories.tsx
export const Disabled: Story = {
  parameters: {
    // TODO: 無効な状態の文字色が、コントラスト比の基準を満たしていない（color-contrast）
    a11y: { test: 'todo' },
  },
}
```

ここで指定した項目だけが、全体の設定に重ねて適用されます。判定基準（検査の対象にするルール）は全体の設定のままです。

`test: 'todo'` を指定したストーリーでは、コメントに書いた違反だけでなく、すべての違反が警告になります。指定している間は、そのストーリーに別の違反が増えてもテストは失敗しません。指定する範囲は、なるべく小さくしてください。

コンポーネントのすべてのストーリーに違反が残っている場合は、コンポーネント単位で指定できます。範囲が広くなるため、一部のストーリーだけに違反がある場合は、ストーリー単位で指定してください。

```typescript
// Button.stories.tsx
export default {
  component: Button,
  parameters: {
    // TODO: ブランド色の背景の上の文字が、コントラスト比の基準を満たしていない（color-contrast）
    a11y: { test: 'todo' },
  },
}
```

### 3. 違反を解消したら、警告の指定を削除する

違反を解消したストーリーから、`test: 'todo'` の指定を削除します。すべて削除できれば、全体がエラーで検査されている状態になります。

違反を解消しても、指定を削除し忘れたことは検知されません。残った指定は、その後に増えた違反も警告にしてしまいます。違反を解消する変更の中で、指定もあわせて削除してください。

### 違反が多く、個別に指定しきれない場合

全体を警告として導入することもできます。ただし、この場合は違反が増えてもテストが失敗しないため、新しい違反の混入は防げません。違反を減らせた時点で、上の方法に切り替えてください。

```typescript
// .storybook/preview.ts
export default {
  parameters: {
    a11y: createA11yParameters({ test: 'todo' }),
  },
}
```

## 違反の直し方

違反の原因は、ストーリーの書き方にあることが少なくありません。ルールを無効にする前に、ストーリーが実際の使い方を再現しているかを確認してください。

| 違反                                         | よくある原因                                       | 直し方                                                                         |
| -------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------ |
| `label`・`select-name`                       | 入力要素だけを単体で表示している                   | 実際の画面と同じように、ラベルを持つコンポーネント（`FormControl` など）で囲む |
| `listitem`・`dlitem`・`aria-required-parent` | 子のコンポーネントだけを単体で表示している         | `decorators` で親のコンポーネントで囲む                                        |
| `button-name`・`link-name`                   | アイコンだけのボタン・リンクに、代替テキストがない | アイコンに代替テキストを設定する                                               |

### 特定のルールを対象から外す

コンポーネントの仕様上、解消できない違反は、理由を書いたうえで該当のストーリーだけ対象から外します。全体の設定では外さないでください。

`@storybook/addon-a11y` は 10.5.0 以上が必要です。それより前のバージョンでは、この設定（検査の対象をタグで絞る指定）と併用すると、ここで外したルールも実行されます。

```typescript
export const Disabled: Story = {
  parameters: {
    a11y: {
      config: {
        // 無効な状態の表示のため、コントラスト比の基準の対象外
        rules: [{ id: 'color-contrast', enabled: false }],
      },
    },
  },
}
```

## 検知できないもの

- 描画が終わった時点で表示されていない要素（開く前のダイアログ・ドロップダウンの中身など）。開いた状態のストーリーを用意するか、`play` で開いてください
- axeが自動で判定できない項目（背景が画像・グラデーションの場合のコントラスト比など）。自動検査を通過しても、アクセシビリティ上の問題がないことは保証されません

## API

### `createA11yParameters(options?)`

`parameters.a11y` に設定する値を返します。

| オプション | 型                           | 既定値    | 説明                                                                                      |
| ---------- | ---------------------------- | --------- | ----------------------------------------------------------------------------------------- |
| `test`     | `'off' \| 'todo' \| 'error'` | `'error'` | 違反を検知した場合の扱い。`off` は検査しない、`todo` は警告、`error` はテストを失敗させる |

### `WCAG_TAGS`

検査の対象にするaxeのルールのタグ（`['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']`）です。

## ライセンス

MIT
