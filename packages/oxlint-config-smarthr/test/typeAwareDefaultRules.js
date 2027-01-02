// oxlint が既定で有効にするルール(correctness カテゴリ)のうち、型情報が必要なもの
// - それぞれ、違反を含むファイルを test/fixtures/src/type-aware-defaults/<ルール名>.ts に置いている
// - oxlint の更新でルールが増えた場合は、index.js で扱いを決めたうえで、ここと fixtures に追加する
export const TYPE_AWARE_DEFAULT_RULES = [
  'typescript/await-thenable',
  'typescript/no-array-delete',
  'typescript/no-base-to-string',
  'typescript/no-duplicate-type-constituents',
  'typescript/no-floating-promises',
  'typescript/no-for-in-array',
  'typescript/no-implied-eval',
  'typescript/no-meaningless-void-operator',
  'typescript/no-misused-spread',
  'typescript/no-redundant-type-constituents',
  'typescript/no-unsafe-unary-minus',
  'typescript/no-useless-default-assignment',
  'typescript/require-array-sort-compare',
  'typescript/restrict-template-expressions',
  'typescript/unbound-method',
]
