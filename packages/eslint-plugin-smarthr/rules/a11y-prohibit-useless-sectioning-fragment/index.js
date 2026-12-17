// FIXME: このルールは smarthr-ui で管理している（kufu/smarthr-ui の packages/smarthr-ui/eslint/rules/a11y-prohibit-useless-sectioning-fragment）。
// ここにあるものは、smarthr-ui/eslint を公開していないバージョンの smarthr-ui を利用しているプロダクト向けに同梱しているコピーで、いずれ削除する。
// ルールの修正・変更は smarthr-ui 側で行うこと（libs/smarthr-ui-rules.js 参照）
const SCHEMA = []

const SECTIONING_FRAGMENT_ELEMENT = 'JSXElement[openingElement.name.name="SectioningFragment"]'
const SECTIONING_CONTENT_ELEMENT = 'JSXOpeningElement[name.name=/((A(rticle|side))|Nav|Section)$/]'
const SECTIONING_LAYOUT_ELEMENT = 'JSXOpeningElement[name.name=/((C(ent|lust)er)|Reel|Sidebar|Stack|Base(Column)?|^Panel|Groupbox)$/]:has(JSXAttribute[name.name=/^(as|forwardedAs)$/][value.value=/^(article|aside|nav|section)$/])'

/**
 * @type {import('@typescript-eslint/utils').TSESLint.RuleModule<''>}
 */
module.exports = {
  meta: {
    type: 'problem',
    schema: SCHEMA,
  },
  create(context) {
    return {
      [`${SECTIONING_FRAGMENT_ELEMENT}:has(:matches(${SECTIONING_CONTENT_ELEMENT}, ${SECTIONING_LAYOUT_ELEMENT}))`]: (node) => {
        context.report({
          node,
          message: `無意味なSectioningFragmentが記述されています。子要素で問題なくセクションは設定されているため、このSectioningFragmentは削除してください
 - 詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/a11y-prohibit-useless-sectioning-fragment`
        })
      },
    }
  },
}
module.exports.schema = SCHEMA
