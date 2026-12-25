'use strict';

const fs = require('fs');
const path = require('path');

const { generateSmarthrUiRules, findSmarthrUiVersion } = require('./libs/smarthr-ui-rules');
const { version } = require('./package.json');

// HINT: smarthr-ui に依存するルールは同梱せず、実行ディレクトリから見つかる smarthr-ui が公開しているものを登録する
// - 同名のルールがある場合は、本パッケージが持つルールを優先する
const rules = { ...generateSmarthrUiRules(), ...generateRulesMap() };

// HINT: ESLintの --cache は、プラグインの name と version が変わらない限りキャッシュ済みの結果を使い続ける
// - smarthr-ui が公開するルールを取り込むため、smarthr-ui を更新するとルールの挙動が変わりうる
// - smarthr-ui のバージョンも version に含め、更新時にキャッシュが無効になるようにする
// - 実行ディレクトリから見つかる smarthr-ui だけを見るため、ワークスペースごとに異なるバージョンを使うモノレポを
//   ルートから実行する場合などは、無効にならないことがある
const smarthrUiVersion = findSmarthrUiVersion(process.cwd());

/**
 * @type {import('eslint').Linter.Config}
 */
module.exports = {
  name: 'eslint-plugin-smarthr',
  version: smarthrUiVersion ? `${version}+smarthr-ui.${smarthrUiVersion}` : version,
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
