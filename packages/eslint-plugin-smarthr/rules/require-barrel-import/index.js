const path = require('path')
const fs = require('fs')
const { getReplacePaths, getRootPath, getPackageRootPath } = require('../../libs/common')
const { getParentDir } = require('../../libs/util')
const {
  REGEX_BARREL_FILE_EXT,
  TARGET_EXTS,
  isBarrelFile,
  createBarrelPurityVisitor,
  extractFileName,
  generateBarrelFilePaths,
  getSiblingBarrelFiles,
  extractExportsFromBarrel,
  findDuplicateExports,
  createDuplicateExportMessage,
} = require('./utils')

const SCHEMA = [
  {
    type: 'object',
    properties: {
      allowedImports: {
        type: 'object',
        patternProperties: {
          '.+': {
            type: 'object',
            patternProperties: {
              '.+': {
                type: ['boolean', 'array' ],
                items: {
                  type: 'string',
                },
                additionalProperties: false
              }
            }
          },
        },
        additionalProperties: true,
      },
      ignores: { type: 'array', items: { type: 'string' }, default: [] },
      additionalBarrelFileNames: { type: 'array', items: { type: 'string' }, default: [] },
    },
    additionalProperties: false,
  }
]

const CWD = process.cwd()
const REGEX_UNNECESSARY_SLASH = /(\/)+/g
const REGEX_INDEX_FILE = /\/index\.(ts|js)x?$/

// HINT: tsconfig.json の読み込みを、ルールが実行されるときまで遅らせるため、初回の利用時に作成する
let pathsInfo
const getPathsInfo = () => {
  if (!pathsInfo) {
    const replacePaths = getReplacePaths()
    const rootPath = getRootPath()

    // Path aliasの情報を事前計算してキャッシュ
    // HINT: tsconfig.json の paths が無い場合は、Path aliasを解決できないため空になる（相対パスのimportだけを検査する）
    const replacePathsInfo = Object.entries(replacePaths || {}).map(([key, values]) => {
      const resolvedPaths = values.map(v => path.resolve(`${CWD}/${v.replace(/\/\*$/, '')}`))
      return {
        key,
        values,
        keyRegex: new RegExp(`^${key}(.+)$`),
        resolvedPaths,
        valueRegexes: resolvedPaths.map(p => new RegExp(`^${p}(.+)$`))
      }
    })

    // @/ と ~/ のパスのみをrootとする（READMEの仕様通り）
    const rootKeys = ['@/', '~/']
    const allRootPaths = replacePathsInfo.reduce((acc, info) => {
      if (rootKeys.includes(info.key)) {
        acc.push(...info.resolvedPaths)
      }
      return acc
    }, [])

    pathsInfo = {
      hasPaths: !!replacePaths,
      replacePathsInfo,
      allRootPaths,
      rootIndexRegex: new RegExp(`^${rootPath}/index\.`),
    }
  }

  return pathsInfo
}

/**
 * Path aliasを絶対パスに変換する
 * @param {string} importPath - import文のパス（例: '@/components/Button'）
 * @returns {string} 絶対パス（例: '/path/to/src/components/Button'）
 */
const resolvePathAlias = (importPath) => {
  if (importPath[0] === '/') {
    return importPath
  }

  for (const { keyRegex, resolvedPaths } of getPathsInfo().replacePathsInfo) {
    if (keyRegex.test(importPath)) {
      return importPath.replace(keyRegex, `${resolvedPaths[0]}/$1`)
    }
  }

  return importPath
}

/**
 * 絶対パスをPath aliasに変換する
 * @param {string} absolutePath - 絶対パス（例: '/path/to/src/components/Button'）
 * @returns {string} Path alias（例: '@/components/Button'）
 */
const convertToPathAlias = (absolutePath) => {
  for (const { key, valueRegexes } of getPathsInfo().replacePathsInfo) {
    for (const regexp of valueRegexes) {
      if (regexp.test(absolutePath)) {
        return absolutePath.replace(regexp, `${key}/$1`).replace(REGEX_UNNECESSARY_SLASH, '/')
      }
    }
  }

  return absolutePath
}

/**
 * 2つのパスの共通の親ディレクトリを見つける
 * @param {string} path1 - パス1
 * @param {string} path2 - パス2
 * @returns {string} 共通の親ディレクトリの絶対パス
 */
const findCommonParent = (path1, path2) => {
  const segments1 = path1.split('/')
  const segments2 = path2.split('/')

  let i = 0
  while (i < segments1.length && i < segments2.length && segments1[i] === segments2[i]) {
    i++
  }

  return segments1.slice(0, i).join('/')
}

/**
 * import先が直接バレルファイルを指しているか検出する
 * @param {string} importedPath - import先の絶対パス
 * @param {Array<string>} barrelFileNames - バレルファイル名のリスト（index, client, server等）
 * @returns {string|undefined} バレルファイルのパス、またはundefined
 */
const detectDirectBarrelImport = (importedPath, barrelFileNames) => {
  // ディレクトリ指定の場合（'.'、'..'、'@/components/Button'など）
  if (fs.existsSync(importedPath) && fs.statSync(importedPath).isDirectory()) {
    for (const ext of TARGET_EXTS) {
      const candidate = `${importedPath}/index.${ext}`
      if (fs.existsSync(candidate)) {
        return candidate
      }
    }
    return undefined
  }

  // ファイル指定の場合（'./index'、'./client'、'@/components/Button/client'など）
  let fileWithExt = null
  for (const ext of TARGET_EXTS) {
    const candidate = `${importedPath}.${ext}`
    if (fs.existsSync(candidate)) {
      fileWithExt = candidate
      break
    }
  }

  if (!fileWithExt) {
    return undefined
  }

  // バレルファイル名のパターンにマッチするかチェック
  const barrelPattern = `\\/(${barrelFileNames.join('|')})\\.(ts|tsx|js|jsx)$`
  if (new RegExp(barrelPattern).test(fileWithExt)) {
    return fileWithExt
  }

  return undefined
}

/**
 * allowedImportsオプションに基づいて、特定のimportが許可されているかチェックする
 * @param {object} node - ImportDeclaration node
 * @param {string} importerDir - import元のディレクトリ
 * @param {Array} targetAllowedImports - 適用されるallowedImportsのキー配列
 * @param {object} allowedImportsConfig - allowedImportsの設定
 * @returns {{ shouldSkip: boolean, deniedModules: Array }} チェック結果
 */
const checkAllowedImports = (node, importerDir, targetAllowedImports, allowedImportsConfig) => {
  let isDenyPath = false
  let deniedModules = []

  for (const allowedKey of targetAllowedImports) {
    const allowedOption = allowedImportsConfig[allowedKey]

    for (const targetModule in allowedOption) {
      const actualTarget = targetModule[0] !== '.'
        ? targetModule
        : path.resolve(`${CWD}/${targetModule}`)

      let importSource = node.source.value

      // 絶対パスの場合は、import元ディレクトリを基準に解決
      if (actualTarget[0] === '/') {
        importSource = path.resolve(`${importerDir}/${importSource}`)
      }

      if (actualTarget !== importSource) {
        continue
      }

      const allowedModules = allowedOption[targetModule] || true

      if (!Array.isArray(allowedModules)) {
        isDenyPath = true
        deniedModules.push(true)
      } else {
        const notAllowedModules = node.specifiers.reduce((acc, s) => {
          const name = s.imported?.name
          if (name && !allowedModules.includes(name)) {
            acc.push(name)
          }
          return acc
        }, [])
        deniedModules.push(notAllowedModules)
      }
    }
  }

  // 完全に許可されている場合はスキップ
  const shouldSkip =
    (isDenyPath && deniedModules[0] === true) ||
    (!isDenyPath && deniedModules.length === 1 && deniedModules[0].length === 0)

  return { shouldSkip, deniedModules }
}

/**
 * import先のパスから親方向に barrel ファイルを探索する
 * @param {string} importedPath - import先の絶対パス
 * @param {string} importerDir - import元のディレクトリ
 * @param {Array<string>} additionalBarrelFileNames - 追加でbarrelファイルとして扱うファイル名（拡張子なし、例: ['client', 'server']）
 * @param {Array<string>} rootPaths - 探索を打ち切るディレクトリ（root dir）のリスト
 * @returns {{ barrelPath: string|undefined, missingBarrel: { fileName: string, parentDir: string }|null }} 見つかったbarrelファイルのパスと、作成すべきbarrelファイル情報
 */
const findBarrelFile = (importedPath, importerDir, additionalBarrelFileNames = [], rootPaths = []) => {
  const pathSegments = importedPath.split('/')
  let currentPath = importedPath
  let barrel
  let missingBarrel = null

  // 優先順位: 追加指定されたファイル名 > index
  const barrelFileNames = [...additionalBarrelFileNames, 'index']

  // import元とimport先の共通の親ディレクトリを見つける
  // 共通の親のbarrelファイルは除外する（同じディレクトリツリー内の相対importには適用されない）
  const commonParent = findCommonParent(importerDir, importedPath)

  // ディレクトリ指定の場合、またはファイルが存在しない場合は親ディレクトリから探索
  if (!fs.existsSync(currentPath) || fs.statSync(currentPath).isDirectory()) {
    pathSegments.pop()
    currentPath = pathSegments.join('/')
  }

  // 見つかったbarrelのファイル名を記録
  // additionalBarrelFileNames（client, server等）が見つかった場合のみ、親方向には同じファイル名のみ探索
  // index.tsが見つかった場合は、親方向にもadditionalBarrelFileNamesを探し続ける
  let foundBarrelFileName = null

  while (pathSegments.length > 0) {
    // 以下の場合は探索終了
    // 1. 共通の親ディレクトリに到達した場合（commonParent自体のbarrelは除外）
    // 2. いずれかのルート（replacePathsのルート、もしくはパッケージのroot dir）に到達した場合
    if (currentPath === commonParent || rootPaths.includes(currentPath)) {
      break
    }

    // 追加指定されたbarrelファイル（client.ts, server.ts等）が見つかっているか
    const isAdditionalBarrelFound = foundBarrelFileName && additionalBarrelFileNames.includes(foundBarrelFileName)

    // 探索するファイル名を決定
    // - まだ見つかっていない、またはindexが見つかった → 全てのbarrelFileNamesを探す
    // - additionalBarrelFileNames（client, server）が見つかった → 同じファイル名のみ探す
    const searchFileNames = isAdditionalBarrelFound
      ? [foundBarrelFileName]
      : barrelFileNames

    // 現在のパスにbarrelファイルがあるかチェック
    let foundBarrel = null
    for (const candidate of generateBarrelFilePaths(currentPath, searchFileNames)) {
      if (fs.existsSync(candidate)) {
        foundBarrel = candidate
        break
      }
    }

    if (foundBarrel) {
      const fileName = extractFileName(foundBarrel)

      if (!foundBarrelFileName) {
        // 最初に見つかったbarrel
        barrel = foundBarrel
        foundBarrelFileName = fileName
      } else if (fileName === foundBarrelFileName) {
        // 同じファイル名の場合は、より親を優先（上書き）
        barrel = foundBarrel
      } else if (isAdditionalBarrelFound && fileName === 'index') {
        // client.tsを探していたが、親でindex.tsしか見つからなかった場合
        // client.tsを作成してexportをまとめるよう促す
        missingBarrel = {
          fileName: foundBarrelFileName,
          parentDir: currentPath,
        }
      }
      // 異なるファイル名の場合は上書きしない（最も近いbarrelを維持）
    } else if (isAdditionalBarrelFound) {
      // client.tsを探していたが見つからなかった場合、index.tsがあるかチェック
      let indexBarrel = null
      for (const candidate of generateBarrelFilePaths(currentPath, ['index'])) {
        if (fs.existsSync(candidate)) {
          indexBarrel = candidate
          break
        }
      }

      if (indexBarrel && !missingBarrel) {
        // index.tsは見つかったが、client.tsがない
        missingBarrel = {
          fileName: foundBarrelFileName,
          parentDir: currentPath,
        }
      }
    }

    // 一階層上に移動
    pathSegments.pop()
    currentPath = pathSegments.join('/')
  }

  return { barrelPath: barrel, missingBarrel }
}

/**
 * @type {import('@typescript-eslint/utils').TSESLint.RuleModule<''>}
 */
module.exports = {
  meta: {
    type: 'suggestion',
    schema: SCHEMA,
  },
  create(context) {
    const option = context.options[0] || {}

    // ignoresオプションでスキップ対象のファイルかチェック
    if (option.ignores) {
      const ignorePatterns = option.ignores.map(pattern => new RegExp(pattern))
      const isIgnored = ignorePatterns.some(regex => regex.test(context.filename))
      if (isIgnored) {
        return {}
      }
    }

    const importerDir = getParentDir(context.filename)

    // HINT: tsconfig.json の paths が無い場合は、root dirを取得できないため、
    // ファイルが属するパッケージ（最も近い package.json があるディレクトリ）をroot dirとして扱う
    const { hasPaths, allRootPaths, rootIndexRegex } = getPathsInfo()
    const packageRootPath = hasPaths ? '' : getPackageRootPath(context.filename)
    const rootPaths = packageRootPath ? [packageRootPath] : allRootPaths
    const isRootBarrel = (barrelPath) =>
      packageRootPath ? barrelPath.startsWith(`${packageRootPath}/index.`) : rootIndexRegex.test(barrelPath)

    // このファイルに適用されるallowedImportsのキーを収集
    const targetAllowedImports = []
    if (option?.allowedImports) {
      for (const pattern in option.allowedImports) {
        if (new RegExp(pattern).test(context.filename)) {
          targetAllowedImports.push(pattern)
        }
      }
    }

    // バレルファイル名のリストを作成
    const additionalBarrelFileNames = option.additionalBarrelFileNames || []
    const barrelFileNames = [...additionalBarrelFileNames, 'index']

    // バレルファイルの純粋性チェックのビジターを作成
    const purityVisitor = createBarrelPurityVisitor(context, barrelFileNames)

    const checkImportOrExport = (node) => {
      // ExportNamedDeclarationでsourceがない場合（通常のexport）はスキップ
      if (node.type === 'ExportNamedDeclaration' && !node.source) {
        return
      }

      // ImportDeclarationまたはExportNamedDeclaration（re-export）を処理
      // allowedImportsチェック（ImportDeclarationのみ）
      let deniedModules = []
      if (node.type === 'ImportDeclaration') {
        const { shouldSkip, deniedModules: denied } = checkAllowedImports(
          node,
          importerDir,
          targetAllowedImports,
          option.allowedImports || {}
        )
        if (shouldSkip) {
          return
        }
        deniedModules = denied
      }

      // import先のパスを絶対パスに変換
      let importedPath = node.source.value

      // 相対パスの場合、絶対パスに変換
      if (importedPath[0] === '.') {
        importedPath = path.resolve(`${importerDir}/${importedPath}`)
      }

      // Path alias（@/, ~/など）を絶対パスに変換
      importedPath = resolvePathAlias(importedPath)

      // 絶対パスでない場合（node_modulesなど）はスキップ
      if (importedPath[0] !== '/') {
        return
      }

      // バレルファイル名のリストを作成（index + 追加指定されたファイル名）
      const additionalBarrelFileNames = option.additionalBarrelFileNames || []
      const barrelFileNames = [...additionalBarrelFileNames, 'index']

      // ========================================
      // 同階層・子階層からのバレルimportチェック
      // ========================================
      // import文が直接バレルファイル（index.ts、client.ts等）を指している場合、
      // import元の位置関係をチェックする
      const directBarrelPath = detectDirectBarrelImport(importedPath, barrelFileNames)
      let useDirectBarrelAsBarrelPath = false

      if (directBarrelPath) {
          const barrelDir = path.dirname(directBarrelPath)

          // import元がバレルと同階層、またはバレルディレクトリ以下にある場合はNG
          if (importerDir === barrelDir || importerDir.startsWith(barrelDir + '/')) {
            // import元がbarrelファイルの場合は、より詳細なチェック（cross-barrel import check）に任せる
            if (!isBarrelFile(context.filename, barrelFileNames)) {
              // import元が通常ファイルの場合のみここでエラー
              const barrelWithAlias = convertToPathAlias(directBarrelPath)

              context.report({
                node,
                message: `バレルファイルからのimportは、そのディレクトリ外部からのみ許可されています。

検出されたバレル: ${barrelWithAlias}
現在のimport:     import from '${node.source.value}'

バレルファイルはディレクトリ外部へのエクスポートにのみ使用してください。
同じディレクトリまたは子ディレクトリ内では、直接相対パスでimportしてください。

詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/require-barrel-import`,
              })
              return
            } else if (importerDir === barrelDir) {
              // import元がbarrelファイルの場合は、次のチェック（cross-barrel import check）に進む
              // 同階層のbarrelファイルの場合、directBarrelPathをbarrelPathとして使用
              useDirectBarrelAsBarrelPath = true
            }
          }
        }

      // ========================================
      // バレルファイルを探索
      // ========================================
      // import先のパスから親方向にバレルファイルを探索
      // 同階層のbarrelファイルへのimportの場合は、directBarrelPathを使用
      let barrelPath, missingBarrel
      if (useDirectBarrelAsBarrelPath) {
        barrelPath = directBarrelPath
        missingBarrel = null
      } else {
        const result = findBarrelFile(importedPath, importerDir, additionalBarrelFileNames, rootPaths)
        barrelPath = result.barrelPath
        missingBarrel = result.missingBarrel
      }

      // barrel が見つからない、またはroot pathのindex.tsの場合はスキップ
      if (!barrelPath || isRootBarrel(barrelPath)) {
        return
      }

      // 親階層でclient.ts/server.tsが見つからず、index.tsのみ見つかった場合
      // barrelファイル自体からのimportでも一貫性チェックは実行
      if (missingBarrel) {
        const missingBarrelWithAlias = convertToPathAlias(`${missingBarrel.parentDir}/${missingBarrel.fileName}`)
        const existingBarrelWithAlias = convertToPathAlias(barrelPath).replace(REGEX_BARREL_FILE_EXT, '')

        context.report({
          node,
          message: `${missingBarrelWithAlias}.ts を作成して、${existingBarrelWithAlias} のexportをまとめてください

親ディレクトリに ${missingBarrel.fileName}.ts が存在しないため、一貫性のあるbarrel構造を保つために作成が必要です。

作成例:
// ${missingBarrelWithAlias}.ts
export * from '${existingBarrelWithAlias}'

詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/require-barrel-import`,
        })

        return
      }

      // ========================================
      // 同階層の他のバレルファイルからのimportチェック
      // ========================================
      // barrelファイル自体からのimportの場合はスキップ
      // ただし、同じディレクトリの「他の」barrelファイルへのimportは禁止
      const barrelDir = barrelPath.substring(0, barrelPath.lastIndexOf('/'))
      const allBarrelsInSameDir = generateBarrelFilePaths(barrelDir, barrelFileNames)
          .filter(fs.existsSync)

      // directBarrelPathがある場合はそれを使用、ない場合は拡張子を追加して探す
      let isImportingFromBarrel = false
      if (directBarrelPath) {
        isImportingFromBarrel = allBarrelsInSameDir.includes(directBarrelPath)
      } else {
        for (const ext of TARGET_EXTS) {
          if (allBarrelsInSameDir.includes(`${importedPath}.${ext}`)) {
            isImportingFromBarrel = true
            break
          }
        }
      }

      if (isImportingFromBarrel) {
        // import元がbarrelファイルでない場合はスキップ
        if (!isBarrelFile(context.filename, barrelFileNames)) {
          return
        }

        // import元とimport先が同じディレクトリにあるかチェック
        // 異なるディレクトリ（親→子、子→親）の場合はスキップ
        if (importerDir !== barrelDir) {
          return
        }

        // import先が自分自身の場合はスキップ
        const importerPath = context.filename
        let isImportingSelf = false
        if (directBarrelPath) {
          isImportingSelf = directBarrelPath === importerPath
        } else {
          for (const ext of TARGET_EXTS) {
            if (`${importedPath}.${ext}` === importerPath) {
              isImportingSelf = true
              break
            }
          }
        }

        if (isImportingSelf) {
          return
        }

        // 同階層の他のbarrelファイルへのimportを検出
        let importedBarrelName = null
        if (directBarrelPath) {
          importedBarrelName = path.basename(directBarrelPath, path.extname(directBarrelPath))
        } else {
          for (const ext of TARGET_EXTS) {
            const name = path.basename(`${importedPath}.${ext}`, path.extname(`${importedPath}.${ext}`))
            if (barrelFileNames.includes(name)) {
              importedBarrelName = name
              break
            }
          }
        }

        const importerBarrelWithAlias = convertToPathAlias(importerPath)

        context.report({
          node,
          message: `同階層の他のバレルファイルからのimportは禁止されています

検出されたパターン:
  ${importerBarrelWithAlias} が同階層の ${importedBarrelName}.ts からimportしています
  → export { ... } from '${node.source.value}'

理由:
バレルファイルを分けている場合（例: index.ts と client.ts）、それぞれに明確な役割があるはずです。
- server component と client component の分離
- public API と internal API の分離
など

同階層のバレルファイル間でimportすると、この意図的な分離が破られ、
両方のbarrelから同じものがexportされることになります。

よくあるケース:
最初は index.ts に全てが混在していたが、分離が必要になり client.ts を作成。
client componentを client.ts に移動したが、index.ts からのexportを削除し忘れた。

解決方法:
1. 適切なバレルファイルを選択する（推奨）
   → 同じコンポーネントを両方のbarrelからexportする必要はありません
   → どちらか一方のbarrelファイルからのみre-exportしてください
   例: client componentなら ${importedBarrelName}.ts から、server componentなら index.ts から

2. barrelファイルの分割が不要な場合は、統合を検討する
   → 最初は分離が必要だと思ったが、実際には不要だった場合など

3. 本当に両方から同じものをexportする必要がある場合のみ
   → 同じ実装ファイルを両方のbarrelファイルからre-exportする
   （このケースは稀です。ほとんどの場合は1または2で解決できます）

詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/require-barrel-import`,
        })
        return
      }

      // barrel パスをPath aliasに変換
      const barrelWithAlias = convertToPathAlias(barrelPath)
      // barrelファイルの拡張子を除去（index.ts → ディレクトリパス、client.ts → client）
      const barrelDirWithAlias = barrelWithAlias.replace(REGEX_INDEX_FILE.test(barrelWithAlias) ? REGEX_INDEX_FILE : REGEX_BARREL_FILE_EXT, '')
      const uniqueDeniedModules = [...new Set(deniedModules.flat())]

      // ========================================
      // エラーメッセージ生成の準備
      // ========================================
      // importしているモジュール名を取得
      const importedModules = node.specifiers.reduce((acc, s) => {
        // ImportDeclaration: s.imported, ExportNamedDeclaration: s.exported
        const name = s.imported?.name || s.exported?.name || s.local?.name
        return name ? (acc ? `${acc}, ${name}` : name) : acc
      }, '')

      // additionalBarrelFileNamesが設定されている場合は、
      // 存在しないファイルも含めて全ての選択肢を表示する
      const hasAdditionalBarrels = option?.additionalBarrelFileNames?.length > 0

      // エラーメッセージに表示するbarrelファイルのリストを作成
      const barrelFilesToShow = hasAdditionalBarrels
        ? barrelFileNames.map(name => {
            // 各barrelファイル名について、存在する拡張子を優先、なければ.tsを使用
            const candidates = TARGET_EXTS.map(ext => `${barrelDir}/${name}.${ext}`)
            return candidates.find(fs.existsSync) || `${barrelDir}/${name}.ts`
          })
        : allBarrelsInSameDir

      // barrelファイルをエラーメッセージ用に変換
      // （path alias変換、import path生成、存在チェック）
      const barrelSuggestions = barrelFilesToShow.map(filePath => {
        const pathWithAlias = convertToPathAlias(filePath)
        const dirWithAlias = pathWithAlias.replace(REGEX_INDEX_FILE.test(pathWithAlias) ? REGEX_INDEX_FILE : REGEX_BARREL_FILE_EXT, '')

        // 元のimport記法（相対パス or path alias）に合わせたimportパスを生成
        let importPath = dirWithAlias
        if (node.source.value[0] === '.') {
          const relativePath = path.relative(importerDir, resolvePathAlias(dirWithAlias))
          importPath = relativePath.startsWith('.') ? relativePath : `./${relativePath}`
        }

        return {
          barrelFile: pathWithAlias,
          importPath,
          fileName: path.basename(filePath),
          exists: fs.existsSync(filePath)
        }
      })

      // 推奨されるimportパスを生成（元の記法に合わせる）
      let suggestedImportPath = barrelDirWithAlias
      if (node.source.value[0] === '.') {
        // 相対パスの場合、barrelDirへの相対パスを計算
        const relativePath = path.relative(importerDir, resolvePathAlias(barrelDirWithAlias))
        suggestedImportPath = relativePath.startsWith('.') ? relativePath : `./${relativePath}`
      }

      // ========================================
      // エラーメッセージを生成
      // ========================================
      // barrelファイルが複数ある、またはadditionalBarrelFileNamesが設定されている場合は
      // 複数選択肢形式で表示（存在しないファイルも含む）
      const shouldShowAllSuggestions = barrelSuggestions.length > 1 || hasAdditionalBarrels

      // 「検出されたバレル」には実際に存在するファイルのみを表示
      const existingBarrels = barrelSuggestions.filter(({ exists }) => exists)

      let suggestionsMessage = ''
      if (shouldShowAllSuggestions) {
        const indexStartWithText = 'index.'
        // index.ts を優先的に表示するためにソート
        const sortedSuggestions = [...barrelSuggestions].sort((a, b) => {
          const isAIndex = a.fileName.startsWith(indexStartWithText)
          const isBIndex = b.fileName.startsWith(indexStartWithText)

          if (isAIndex) {
            if (!isBIndex) {
              return -1
            }
          } else if (isBIndex) {
             return 1
          }

          return 0
        })

        suggestionsMessage = '\n推奨されるimport（以下のいずれか）:\n' +
          sortedSuggestions.map(({ importPath, fileName, exists }) =>
            `  - import { ${importedModules} } from '${importPath}' // ${fileName}${exists ? '' : ' (作成が必要)'}`
          ).join('\n')

        // 存在しないファイルがある場合は注意メッセージを追加
        if (existingBarrels.length < barrelSuggestions.length) {
          suggestionsMessage += '\n\n※ 存在しないバレルファイルは必要に応じて作成してください。'
        }
      } else {
        suggestionsMessage = `\n推奨されるimport:  import { ${importedModules} } from '${suggestedImportPath}'`
      }
      const barrelFilesInfo = existingBarrels.length > 1
        ? existingBarrels.reduce((acc, { barrelFile }) => acc ? `${acc}, ${barrelFile}` : barrelFile, '')
        : barrelWithAlias

      // ========================================
      // エラーを報告
      // ========================================
      context.report({
        node,
        message: uniqueDeniedModules.length
          ? `${uniqueDeniedModules.join(', ')} は ${barrelDirWithAlias} からimportしてください`
          : `バレルファイルを経由してimportしてください

検出されたバレル: ${barrelFilesInfo}
現在のimport:      import { ${importedModules} } from '${node.source.value}'${suggestionsMessage}

注意: バレルファイルに ${importedModules} のexportが必要です。
      存在しない場合は対象のファイルに追加してください。

詳細: https://github.com/kufu/tamatebako/tree/master/packages/eslint-plugin-smarthr/rules/require-barrel-import`,
        })
    }

    // 重複exportチェックが必要かどうか
    // barrelFileNamesが2つ以上ある場合のみ、同じディレクトリに複数のバレルファイルが存在する可能性がある
    const shouldCheckDuplicateExports = barrelFileNames.length > 1

    // 現在のファイルがバレルファイルかチェック
    const currentFilePath = context.filename
    const currentIsBarrel = shouldCheckDuplicateExports && isBarrelFile(currentFilePath, barrelFileNames)

    // バレルファイルのexportを収集（重複チェック用）
    const currentBarrelExports = []

    // purityVisitorとimport/exportチェックをマージ
    return {
      ...purityVisitor,
      ImportDeclaration: (node) => {
        // purity checkerのImportDeclarationを先に実行
        if (purityVisitor.ImportDeclaration) {
          purityVisitor.ImportDeclaration(node)
        }
        // import/exportチェックを実行
        checkImportOrExport(node)
      },
      ExportNamedDeclaration: (node) => {
        // purity checkerのExportNamedDeclarationを先に実行（存在する場合）
        if (purityVisitor.ExportNamedDeclaration) {
          purityVisitor.ExportNamedDeclaration(node)
        }
        // import/exportチェックを実行（re-exportの場合のみ）
        checkImportOrExport(node)

        // バレルファイルからのre-exportを記録（重複チェック用）
        if (currentIsBarrel && node.source && node.specifiers && node.specifiers.length > 0) {
          // sourceファイルを絶対パスに変換
          const sourceRelative = node.source.value
          let sourceFile = path.resolve(importerDir, sourceRelative)

          // 拡張子がない場合、実際に存在するファイルを探す
          if (!path.extname(sourceFile)) {
            for (const ext of TARGET_EXTS) {
              const candidate = `${sourceFile}.${ext}`
              if (fs.existsSync(candidate)) {
                sourceFile = candidate
                break
              }
            }
          }

          for (const specifier of node.specifiers) {
            if (specifier.type === 'ExportSpecifier') {
              currentBarrelExports.push({
                node: specifier,
                exportedName: specifier.exported.name,
                sourceFile,
                importedName: specifier.local.name,
              })
            }
          }
        }
      },
      'Program:exit': () => {
        // ファイルの処理が終わった後に重複チェックを実行
        // currentIsBarrelの定義でbarrelFileNames.length > 1も判定済み
        if (currentIsBarrel) {
          for (const { node, exportedName, siblingPath, sourceFile, importedName } of findDuplicateExports(currentFilePath, currentBarrelExports, barrelFileNames)) {
            context.report({
              node,
              message: createDuplicateExportMessage(exportedName, currentFilePath, siblingPath, sourceFile, importedName),
            })
          }
        }
      },
    }
  },
}
module.exports.schema = SCHEMA
