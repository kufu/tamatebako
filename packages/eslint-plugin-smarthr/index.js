'use strict';

const fs = require('fs');
const path = require('path');

const { generateMovedToSmarthrUiRules } = require('./libs/moved-to-smarthr-ui-rules');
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
