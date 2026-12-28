'use strict';

const fs = require('fs');
const path = require('path');

const { MOVED_TO_SMARTHR_UI_RULE_NAMES, generateMovedToSmarthrUiRules } = require('./libs/moved-to-smarthr-ui-rules');
const { version } = require('./package.json');

// HINT: smarthr-ui に移行したルールは、移行を案内するためのルール(実行されると必ずエラーになる)として残している
// - 同名のルールがある場合は、本パッケージが持つルールを優先する
const rules = { ...generateMovedToSmarthrUiRules(), ...generateRulesMap() };

/**
 * @type {import('eslint').Linter.Config}
 */
module.exports = {
  name: 'eslint-plugin-smarthr',
  version,
  rules,
  // HINT: eslint-config-smarthr / oxlint-config-smarthr が、移行を案内するためのルールをまとめて無効にする設定
  // (withoutSmarthrUi)を生成するために使う
  movedToSmarthrUiRuleNames: MOVED_TO_SMARTHR_UI_RULE_NAMES,
  plugins: {
    recommended: generateRecommendedConfig(rules),
  }
}

function generateRulesMap() {
  let rulesPath = path.join(__dirname, 'rules');
  let dirs = fs.readdirSync(rulesPath);

  let rulesMap = {};
  for (let dir of dirs) {
    // HINT: smarthr-ui に移行したルールは、案内用のREADMEのみを残している
    if (fs.existsSync(path.join(rulesPath, dir, 'index.js'))) {
      rulesMap[path.parse(dir).name] = require(`./rules/${dir}`);
    }
  }
  return rulesMap;
}

function generateRecommendedConfig(rules) {
  let config = {
    name: 'eslint-plugin-smarthr/recommended',
    rules: {},
  };

  for (let ruleName of Object.keys(rules)) {
    config.rules[`smarthr/${ruleName}`] = 'off';
  }

  return config;
}
