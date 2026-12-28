const JSON5 = require('json5')
const path = require('path')
const fs = require('fs')

const PATHS_REQUIRED_MESSAGE = 'tsconfig.json の compilerOptions.paths に `"@/*": ["any_path/*"]` 形式でフロントエンドのroot dir を指定してください'

// tsconfig.json の compilerOptions.paths を読み込む
// HINT: 読み込めない場合も例外にはせず、理由をerrorとして返す。例外にするかどうかは、利用するルールが決める
const loadTsconfigPaths = () => {
  const cwd = process.cwd()
  const eslintrc = (() => {
    let file = `${cwd}/.eslintrc.js`
    if (fs.existsSync(file)) {
      return require(file)
    }

    file = `${cwd}/.eslintrc`

    if (fs.existsSync(file)) {
      return JSON5.parse(fs.readFileSync(file))
    }

    return {}
  })()

  const tsconfigFile = `${cwd}/${eslintrc.parserOptions?.project || 'tsconfig.json'}`

  if (!fs.existsSync(tsconfigFile)) {
    return { replacePaths: null, error: `${tsconfigFile} を設置してください` }
  }

  const { compilerOptions } = JSON5.parse(fs.readFileSync(tsconfigFile))

  if (!compilerOptions || !compilerOptions.paths) {
    return { replacePaths: null, error: PATHS_REQUIRED_MESSAGE }
  }

  const regexp = /\*$/
  const replacePaths = Object.entries(compilerOptions.paths).reduce((prev, [key, values]) => {
    return {
      ...prev,
      [key.replace(regexp, '')]: values.map((v) => v.replace(regexp, '')),
    }
  }, {})

  return { replacePaths, error: null }
}

let tsconfigPaths

// HINT: このファイルの読み込み時に tsconfig.json を読み込むと、tsconfig.json を必要としないルールしか
// 利用していない場合でも、プラグインの読み込みに失敗する。
// そのため、tsconfig.json を必要とするルールが実行されるとき（createの中）に、初回だけ読み込む
const getTsconfigPaths = () => {
  if (tsconfigPaths === undefined) {
    tsconfigPaths = loadTsconfigPaths()
  }

  return tsconfigPaths
}

/**
 * tsconfig.json の compilerOptions.paths を取得する
 *
 * @returns {Record<string, string[]> | null} pathsの対応表。tsconfig.json、もしくは compilerOptions.paths が無い場合はnull
 */
const getReplacePaths = () => getTsconfigPaths().replacePaths

/**
 * tsconfig.json の compilerOptions.paths を読み込めなかった理由を取得する
 *
 * @returns {string | null} エラーメッセージ。読み込めている場合はnull
 */
const getTsconfigPathsError = () => getTsconfigPaths().error

let rootPath

/**
 * tsconfig.json の compilerOptions.paths から、フロントエンドのroot dir（`@/`・`~/` の対応先）を取得する
 *
 * @returns {string} root dirの絶対パス。取得できない場合は空文字
 */
const getRootPath = () => {
  if (rootPath === undefined) {
    const replacePaths = getReplacePaths()
    const p = replacePaths ? (replacePaths['@/'] || replacePaths['~/'] || [])[0] : undefined

    rootPath = p ? path.resolve(`${process.cwd()}/${p.replace(/\/\*$/, '')}`) : ''
  }

  return rootPath
}

// HINT: lint対象のファイルごとに package.json を探すと、ファイル数に比例してファイルシステムへのアクセスが増えるため、
// 辿ったディレクトリの結果を、プロセスが終了するまで保持する。
// エディタの拡張機能など、プロセスが残り続ける環境では、package.json を追加・削除しても、
// プロセスを再起動するまで結果に反映されない
const packageRootPaths = new Map()

/**
 * ファイルが属するパッケージのroot dir（ファイルから祖先へ辿って、最初に package.json があるディレクトリ）を取得する
 *
 * @param {string} filename - lint対象のファイルの絶対パス
 * @returns {string} パッケージのroot dirの絶対パス。package.json が見つからない場合は空文字
 */
const getPackageRootPath = (filename) => {
  if (!path.isAbsolute(filename)) {
    return ''
  }

  const visited = []
  let dir = path.dirname(filename)
  let result = ''

  while (true) {
    if (packageRootPaths.has(dir)) {
      result = packageRootPaths.get(dir)
      break
    }

    visited.push(dir)

    if (fs.existsSync(path.join(dir, 'package.json'))) {
      result = dir
      break
    }

    const parent = path.dirname(dir)

    if (parent === dir) {
      break
    }

    dir = parent
  }

  visited.forEach((visitedDir) => packageRootPaths.set(visitedDir, result))

  return result
}

module.exports = { PATHS_REQUIRED_MESSAGE, getReplacePaths, getTsconfigPathsError, getRootPath, getPackageRootPath }
