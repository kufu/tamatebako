// CommonJS の .js ファイル。トップレベルの function・var は、グローバルにならない
const path = require('node:path')

function helper() {
  return path.sep
}

var count = 0

module.exports = { helper, count }
