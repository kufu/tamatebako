import smarthr from 'eslint-plugin-smarthr'

// ブラウザ向けのコードを前提にした実行環境(グローバル変数)の指定
const ENV = {
  builtin: true,
  browser: true,
  commonjs: true,
  es2016: true,
}

/**
 * SmartHR 全社共通の oxlint 設定
 *
 * eslint-config-smarthr の oxlint 版。
 * プロダクト横断で共有するルールセットを定義する。
 *
 * NOTE: ESLint / oxlint 併用期間中は、ルールの追加・変更時に
 * eslint-config-smarthr (packages/eslint-config-smarthr/index.js) にも同じ修正を適用すること。
 *
 * @type {import('oxlint').OxlintConfig}
 */
const config = {
  plugins: ['typescript', 'import', 'react', 'jsx-a11y'],
  jsPlugins: ['eslint-plugin-smarthr'],
  // HINT: 型情報つきの実行(oxlint-tsgolint)を標準にしている。型情報が必要なルール(typescript/dot-notation など)が実行される
  // - oxlint-tsgolint は必須の peerDependencies にしている(pnpm・npm では、利用側に自動でインストールされる)
  // - 利用側で無効にする場合は、利用側の設定で options: { typeAware: false } を指定する
  //   (その場合、型情報が必要なルールは、エラーにならず、実行されないだけになる)
  // - 詳細は README の「Type-aware linting」を参照
  options: { typeAware: true },
  // HINT: ルートの env は、この設定を extends で取り込んだ利用側には引き継がれない(この設定を単独で使う場合にだけ効く)。
  // 利用側に届けるため、下の overrides でも同じ内容を指定している
  env: ENV,
  rules: {

    // === ESLint recommended ===
    'constructor-super': 'error',
    'for-direction': 'error',
    'no-async-promise-executor': 'error',
    'no-case-declarations': 'error',
    'no-class-assign': 'error',
    'no-compare-neg-zero': 'error',
    'no-cond-assign': 'error',
    'no-const-assign': 'error',
    'no-constant-binary-expression': 'error',
    'no-constant-condition': 'error',
    'no-control-regex': 'error',
    'no-debugger': 'error',
    'no-delete-var': 'error',
    'no-dupe-class-members': 'error',
    'no-dupe-else-if': 'error',
    'no-dupe-keys': 'error',
    'no-duplicate-case': 'error',
    'no-empty': 'error',
    'no-empty-character-class': 'error',
    'no-empty-pattern': 'error',
    'no-empty-static-block': 'error',
    'no-ex-assign': 'error',
    'no-extra-boolean-cast': 'error',
    'no-fallthrough': 'error',
    'no-func-assign': 'error',
    'no-global-assign': 'error',
    'no-import-assign': 'error',
    'no-invalid-regexp': 'error',
    'no-irregular-whitespace': 'error',
    'no-loss-of-precision': 'error',
    'no-misleading-character-class': 'error',
    'no-new-native-nonconstructor': 'error',
    'no-nonoctal-decimal-escape': 'error',
    'no-obj-calls': 'error',
    'no-prototype-builtins': 'error',
    // HINT: eslint-config-smarthr では、TypeScript のファイルで無効になっている(typescript-eslint の推奨設定による。TypeScript が検査するため)。
    // 有効にすると、型と値を同じ名前で宣言している箇所が検知される。
    // TypeScript のファイルだけを対象にする overrides は使っていない(extends で取り込んだ設定の overrides は、
    // 利用側のルートの rules より優先され、利用側で調整しにくくなるため)
    'no-redeclare': 'off',
    'no-regex-spaces': 'error',
    'no-self-assign': 'error',
    'no-setter-return': 'error',
    'no-shadow-restricted-names': 'error',
    'no-sparse-arrays': 'error',
    'no-this-before-super': 'error',
    'no-unsafe-finally': 'error',
    'no-unsafe-negation': 'error',
    'no-unsafe-optional-chaining': 'error',
    'no-unused-labels': 'error',
    'no-unused-private-class-members': 'error',
    'no-useless-backreference': 'error',
    'no-useless-catch': 'error',
    'no-useless-escape': 'error',
    'no-with': 'error',
    'require-yield': 'error',
    'use-isnan': 'error',
    'valid-typeof': ['error', { requireStringLiterals: true }],

    // === ESLint best practices ===
    'array-callback-return': 'warn',
    'arrow-body-style': ['error', 'as-needed'],
    'block-scoped-var': 'warn',
    'default-param-last': 'error',
    eqeqeq: 'error',
    'import/no-duplicates': 'error',
    'no-caller': 'error',
    'no-div-regex': 'warn',
    'no-eval': 'error',
    'no-extend-native': 'error',
    'no-implicit-coercion': 'error',
    // HINT: 型情報を使わない版。下の typescript/no-implied-eval(型情報を使う版。warn で有効にしている)とは別のルール
    // - setTimeout('…') などは、env で browser などの実行環境が有効な場合に検知される(READMEの「env(実行環境)について」を参照)
    'no-implied-eval': 'error',
    'no-inner-declarations': 'warn',
    'no-iterator': 'error',
    'no-label-var': 'error',
    'no-lone-blocks': 'error',
    'no-loop-func': 'warn',
    'no-new-func': 'error',
    'no-new-wrappers': 'error',
    'no-proto': 'error',
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            // `import React from 'react';` を禁止する
            name: 'react',
            importNames: ['default'],
            message: 'React 17+ では default import は不要なので削除してください。',
          },
        ],
      },
    ],
    'no-return-assign': 'error',
    'no-script-url': 'warn',
    'no-self-compare': 'error',
    'no-sequences': 'error',
    'no-shadow': 'error',
    'no-throw-literal': 'error',
    'no-unmodified-loop-condition': 'warn',
    'no-unused-expressions': 'error',
    'no-useless-call': 'warn',
    'no-useless-computed-key': 'error',
    'no-useless-concat': 'error',
    'no-useless-rename': 'error',
    'no-var': 'error',
    'no-void': 'error',
    'object-shorthand': ['error', 'properties'],
    'prefer-arrow-callback': 'warn',
    // HINT: prefer-const・prefer-spread は、eslint-config-smarthr では TypeScript のファイルで error になる
    // (typescript-eslint の推奨設定による。JavaScript のファイルでは warn)。TypeScript のファイルに合わせて error にしている
    'prefer-const': ['error', { destructuring: 'all', ignoreReadBeforeAssign: true }],
    'prefer-numeric-literals': 'error',
    'prefer-regex-literals': 'error',
    'prefer-rest-params': 'error',
    'prefer-spread': 'error',
    radix: 'error',
    'sort-imports': ['error', { ignoreDeclarationSort: true }],
    'symbol-description': 'error',
    'vars-on-top': 'warn',
    'no-array-constructor': 'error',

    // === React recommended ===
    'react/jsx-key': 'error',
    'react/jsx-no-comment-textnodes': 'error',
    'react/jsx-no-duplicate-props': 'error',
    'react/jsx-no-target-blank': 'error',
    'react/jsx-no-undef': 'error',
    'react/no-children-prop': 'warn',
    'react/no-danger-with-children': 'error',
    'react/no-direct-mutation-state': 'error',
    'react/no-find-dom-node': 'error',
    'react/no-is-mounted': 'error',
    'react/no-render-return-value': 'error',
    'react/no-string-refs': 'error',
    'react/no-unescaped-entities': 'warn',
    'react/no-unknown-property': 'error',

    // === React hooks ===
    'react/exhaustive-deps': 'error',
    'react/rules-of-hooks': 'error',

    // === jsx-a11y ===
    'jsx-a11y/alt-text': 'warn',
    'jsx-a11y/anchor-has-content': 'warn',
    'jsx-a11y/aria-activedescendant-has-tabindex': 'warn',
    'jsx-a11y/aria-props': 'warn',
    'jsx-a11y/aria-role': 'warn',
    'jsx-a11y/aria-unsupported-elements': 'warn',
    'jsx-a11y/heading-has-content': 'warn',
    'jsx-a11y/html-has-lang': 'error',
    'jsx-a11y/iframe-has-title': 'warn',
    'jsx-a11y/label-has-associated-control': 'warn',
    'jsx-a11y/lang': 'error',
    'jsx-a11y/media-has-caption': 'warn',
    'jsx-a11y/mouse-events-have-key-events': 'warn',
    'jsx-a11y/no-access-key': 'warn',
    'jsx-a11y/no-autofocus': 'warn',
    'jsx-a11y/no-distracting-elements': 'warn',
    'jsx-a11y/no-noninteractive-tabindex': 'warn',
    'jsx-a11y/no-redundant-roles': 'warn',
    'jsx-a11y/role-has-required-aria-props': 'warn',
    'jsx-a11y/role-supports-aria-props': 'warn',
    'jsx-a11y/scope': 'warn',
    'jsx-a11y/tabindex-no-positive': 'warn',

    // === React additional rules ===
    'react/jsx-curly-brace-presence': [
      'error',
      {
        props: 'never',
        children: 'ignore', // HINT: {' '} などを許容するため
        propElementValues: 'always',
      },
    ],
    'react/jsx-filename-extension': ['error', { extensions: ['.tsx', '.jsx'] }],
    'react/jsx-fragments': ['error', 'syntax'],
    'react/jsx-no-useless-fragment': 'error',
    'react/jsx-pascal-case': ['warn', { allowAllCaps: true }],
    'react/no-did-mount-set-state': 'error',
    // HINT: react/no-did-update-set-state は、eslint-config-smarthr では error だが、ここでは指定していない(oxlint の既定の warn のまま)
    // - eslint-plugin-react の実装は、React 16.3.0 以降では何も検査しない(componentDidUpdate での setState は、条件つきであれば正当な書き方のため)
    // - oxlint の実装は React のバージョンを見ずに検知するため、error にすると、ESLint では検知されない箇所で lint が失敗する
    'react/no-redundant-should-component-update': 'error',
    'react/no-this-in-sfc': 'error',
    'react/no-will-update-set-state': 'error',
    'react/prefer-es6-class': 'error',
    'react/style-prop-object': 'error',
    'react/void-dom-elements-no-children': 'error',

    // === TypeScript ===
    // HINT: dot-notation・return-await は、型情報が必要なルール。型情報つきの実行(上の options.typeAware)によって実行される
    // (利用側が型情報つきの実行を無効にしている場合は、エラーにならず、実行されないだけ)。READMEの「Type-aware linting」を参照
    'typescript/dot-notation': 'error',
    // HINT: eslint-config-smarthr の no-return-await に相当する(oxlint には no-return-await が無い)
    // - in-try-catch: try の外の return await を検知する。try の中では、逆に await せずに Promise を return している場合を検知する
    //   (no-return-await は検知しない。await が無いと、その Promise の失敗を catch できないため)
    'typescript/return-await': ['error', 'in-try-catch'],

    // === TypeScript (型情報が必要なルールのうち、oxlint が既定で有効にするもの) ===
    // HINT: 型情報つきの実行を有効にすると、oxlint が既定で有効にするルール(correctness カテゴリ)のうち、型情報が必要なものも
    // 実行されるようになる。この設定では、それらすべての重大度を明示している(https://github.com/kufu/tamatebako/issues/1880)
    // - 重大度は、oxlint の既定と同じ warn。明示しているのは、利用側の categories の指定や、oxlint の更新による既定の変更に
    //   左右されないようにするためと、error に変更する時期を TODO で追えるようにするため
    // - 利用側で重大度を変える場合は、利用側のルートの rules で指定する(overrides ではなく rules に書いているため、利用側の指定が優先される)
    // - 検知の内容と直し方は、READMEの「oxlint が既定で有効にするルールについて」を参照
    // - oxlint を更新する際は、型情報つきの実行で既定で動くルールが増えていないかを確認し、この一覧を見直すこと
    //   (ここで指定していないルールは、利用側で自動的に実行されるようになる。既定の重大度は warn)
    //   確認の仕方: `oxlint --rules -f json` の出力で、category が correctness、type_aware が true のルールを列挙する
    'typescript/await-thenable': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/no-array-delete': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/no-base-to-string': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/no-duplicate-type-constituents': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/no-floating-promises': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/no-for-in-array': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    // HINT: 型情報を使って判定する版。上で有効にしている no-implied-eval(型情報を使わない版)とは別のルールで、両方が実行される
    'typescript/no-implied-eval': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/no-meaningless-void-operator': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/no-misused-spread': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/no-redundant-type-constituents': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/no-unsafe-unary-minus': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    // HINT: tsconfig で strictNullChecks(strict)が無効のプロジェクトでは、違反の有無にかかわらず、すべてのファイルで
    // 「This rule requires the `strictNullChecks` compiler option to be turned on」が出る(READMEを参照)
    'typescript/no-useless-default-assignment': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/require-array-sort-compare': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    'typescript/restrict-template-expressions': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定
    // HINT: フックの戻り値の分割代入(const { fn } = useXxx())など、this を使わない関数も、型がメソッドの記法であれば検知される
    'typescript/unbound-method': 'warn', // TODO: 2027/01にwarn導入。問題なければerrorに変更予定

    // === TypeScript (型情報が不要なルール) ===
    'typescript/no-duplicate-enum-values': 'error',
    'typescript/no-empty-object-type': 'error',
    'typescript/no-extra-non-null-assertion': 'error',
    'typescript/no-misused-new': 'error',
    'typescript/no-namespace': 'error',
    'typescript/no-non-null-asserted-optional-chain': 'error',
    'typescript/no-require-imports': 'error',
    'typescript/no-this-alias': 'error',
    'typescript/no-unnecessary-type-constraint': 'error',
    'typescript/no-unsafe-declaration-merging': 'error',
    'typescript/no-unsafe-function-type': 'error',
    'typescript/no-wrapper-object-types': 'error',
    'typescript/prefer-as-const': 'error',
    'typescript/triple-slash-reference': 'error',
    'typescript/array-type': ['error', { default: 'array-simple' }],
    'typescript/unified-signatures': 'warn',
    'typescript/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
    'typescript/no-import-type-side-effects': 'error',

    // === eslint-plugin-smarthr ===
    'eslint-plugin-smarthr/a11y-anchor-has-href-attribute': 'error',
    'eslint-plugin-smarthr/a11y-aria-labelledby': 'error',
    'eslint-plugin-smarthr/a11y-clickable-element-has-text': 'error',
    'eslint-plugin-smarthr/a11y-form-control-in-form': 'error',
    'eslint-plugin-smarthr/a11y-heading-in-sectioning-content': 'error',
    'eslint-plugin-smarthr/a11y-help-link-with-support-href': 'error',
    'eslint-plugin-smarthr/a11y-image-has-alt-attribute': 'error',
    'eslint-plugin-smarthr/a11y-input-has-name-attribute': 'error',
    'eslint-plugin-smarthr/a11y-input-in-form-control': 'error',
    'eslint-plugin-smarthr/a11y-numbered-text-within-ol': 'error',
    'eslint-plugin-smarthr/a11y-prohibit-checkbox-or-radio-in-table-cell': 'error',
    'eslint-plugin-smarthr/a11y-prohibit-input-maxlength-attribute': 'error',
    'eslint-plugin-smarthr/a11y-prohibit-input-placeholder': 'error',
    'eslint-plugin-smarthr/a11y-prohibit-overflow-hidden': 'error',
    'eslint-plugin-smarthr/a11y-prohibit-sectioning-content-in-form': 'error',
    'eslint-plugin-smarthr/a11y-prohibit-useless-sectioning-fragment': 'error',
    'eslint-plugin-smarthr/a11y-scroller-has-tabindex': 'error',
    'eslint-plugin-smarthr/a11y-trigger-has-button': 'error',
    'eslint-plugin-smarthr/best-practice-for-async-current-target': 'error',
    'eslint-plugin-smarthr/best-practice-for-button-element': 'error',
    'eslint-plugin-smarthr/best-practice-for-consecutive-definition-list': 'error',
    'eslint-plugin-smarthr/best-practice-for-date': 'error',
    'eslint-plugin-smarthr/best-practice-for-data-test-attribute': 'off',
    'eslint-plugin-smarthr/best-practice-for-default-props': 'error',
    'eslint-plugin-smarthr/best-practice-for-interactive-element': 'error',
    'eslint-plugin-smarthr/best-practice-for-lazy-variable': ['error', { fix: false }],
    'eslint-plugin-smarthr/best-practice-for-layouts': 'error',
    'eslint-plugin-smarthr/best-practice-for-nested-attributes-array-index': 'error',
    'eslint-plugin-smarthr/best-practice-for-no-empty-jsx-expression': 'warn', // TODO: 2026/11にwarn導入。問題なければerrorに変更予定
    'eslint-plugin-smarthr/best-practice-for-no-unnecessary-variable': 'off',
    'eslint-plugin-smarthr/best-practice-for-object-props': 'error',
    'eslint-plugin-smarthr/best-practice-for-unstable-dependencies': 'error',
    'eslint-plugin-smarthr/best-practice-for-optional-chaining': 'error',
    'eslint-plugin-smarthr/best-practice-for-prohibit-import-smarthr-ui-local': 'error',
    'eslint-plugin-smarthr/best-practice-for-reduce-redundant-calls': 'error',
    'eslint-plugin-smarthr/best-practice-for-remote-trigger-dialog': 'error',
    'eslint-plugin-smarthr/best-practice-for-rest-parameters': ['warn', { fix: false }], // TODO: 2026/11にwarn導入。問題なければerrorに変更予定
    'eslint-plugin-smarthr/best-practice-for-spread-syntax': [ 'error', { fix: true } ],
    'eslint-plugin-smarthr/best-practice-for-tailwind-prohibit-root-margin': 'off',
    'eslint-plugin-smarthr/best-practice-for-tailwind-variants': 'off',
    'eslint-plugin-smarthr/best-practice-for-text-component': 'error',
    'eslint-plugin-smarthr/best-practice-for-unnesessary-early-return': 'off', // TODO: 2025/12に導入。導入したプロダクトの数に応じてerror化を検討予定
    'eslint-plugin-smarthr/component-name': 'error',
    'eslint-plugin-smarthr/design-system-guideline-bulk-action-row-button': 'error',
    'eslint-plugin-smarthr/design-system-guideline-prefer-panel': 'warn', // TODO: 2026/12にwarn導入。問題なければerrorに変更予定
    'eslint-plugin-smarthr/design-system-guideline-prohibit-dialog-button-icon': 'error',
    'eslint-plugin-smarthr/design-system-guideline-prohibit-disabled-while-pending': 'error',
    'eslint-plugin-smarthr/design-system-guideline-prohibit-double-icons': 'off',
    'eslint-plugin-smarthr/design-system-guideline-prohibit-information-panel-in-white-bg': 'error',
    'eslint-plugin-smarthr/design-system-guideline-prohibit-input-affix-interactive-element': 'error',
    'eslint-plugin-smarthr/design-system-guideline-table-in-panel': 'warn', // TODO: 2026/12にwarn導入。問題なければerrorに変更予定
    'eslint-plugin-smarthr/format-import-path': 'off',
    'eslint-plugin-smarthr/format-translate-component': 'off',
    'eslint-plugin-smarthr/no-import-other-domain': 'off',
    'eslint-plugin-smarthr/prohibit-export-array-type': 'error',
    'eslint-plugin-smarthr/prohibit-file-name': 'off',
    'eslint-plugin-smarthr/prohibit-import': 'off',
    'eslint-plugin-smarthr/prohibit-path-within-template-literal': 'off',
    'eslint-plugin-smarthr/require-barrel-import': 'error',
    'eslint-plugin-smarthr/require-declaration': 'off',
    'eslint-plugin-smarthr/require-export': 'off',
    'eslint-plugin-smarthr/require-i18n-text': 'error',
    'eslint-plugin-smarthr/require-i18n-translation-sync': 'error',
    'eslint-plugin-smarthr/require-import': 'off',
    'eslint-plugin-smarthr/require-safe-browser-translation': 'warn', // TODO: 2026/11にwarn導入。問題なければerrorに変更予定
    'eslint-plugin-smarthr/trim-props': 'error',
  },
  overrides: [
    {
      // HINT: env を利用側に届けるための指定。ルートの env は extends では引き継がれないが、overrides は利用側でも適用される
      // - env が無いと、ブラウザなどの実行環境が提供するグローバル変数を前提にするルール(no-implied-eval など)が検知しない
      // - overrides にはルール(rules)を書かないこと。extends で取り込まれた設定の overrides は、利用側のルートの rules より優先され、
      //   利用側で調整できなくなる。env は追加していく方向の指定で、利用側が別の実行環境(node など)を足す妨げにならないため、ここに書いている
      // - 利用側でこの env を打ち消す場合は、利用側の overrides で指定する(利用側のルートの env では打ち消せない)
      files: ['**/*'],
      env: ENV,
    },
  ],
}

export default config

/**
 * smarthr-ui に移行したルールを案内するためのルール(eslint-plugin-smarthr/xxx)を、まとめて無効にする設定
 *
 * HINT: smarthr-ui のコンポーネントを前提にしているルールは smarthr-ui に移行しており、eslint-plugin-smarthr は
 * 同名のルールを「実行されると必ずエラーになる案内用のルール」として残している
 * - smarthr-ui を利用しているプロジェクトは、smarthr-ui が公開する推奨設定(smarthr-ui/eslint)を取り込む(案内用のルールも無効になる)
 * - smarthr-ui を利用していないプロジェクトは、この設定を extends に追加して案内用のルールを無効にする
 * - 案内用のルールを持たないバージョンの eslint-plugin-smarthr では、何も設定しない
 *
 * @type {import('oxlint').OxlintConfig}
 */
export const withoutSmarthrUi = {
  rules: Object.fromEntries(
    (smarthr.movedToSmarthrUiRuleNames ?? []).map((name) => [`eslint-plugin-smarthr/${name}`, 'off']),
  ),
}
