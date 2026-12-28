const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

// HINT: libs/common.js は実行ディレクトリの tsconfig.json を読み込むため、
// 実行ディレクトリを変えた別プロセスでプラグインを読み込んで確認する
const INDEX_PATH = path.resolve(__dirname, '../index.js')
const ESLINT_PATH = require.resolve('eslint')

/**
 * 指定したディレクトリを実行ディレクトリにして、ファイルをlintした結果を返す
 */
const lintInDirectory = (cwd, { rules, filename, code }) => {
  const script = `
    try {
      const { Linter } = require(${JSON.stringify(ESLINT_PATH)})
      const plugin = require(${JSON.stringify(INDEX_PATH)})
      const messages = new Linter().verify(
        ${JSON.stringify(code)},
        [{ files: ['**/*.ts', '**/*.tsx'], plugins: { smarthr: plugin }, rules: ${JSON.stringify(rules)} }],
        { filename: ${JSON.stringify(filename)} },
      )
      process.stdout.write(JSON.stringify({ messages: messages.map((m) => m.message) }))
    } catch (e) {
      process.stdout.write(JSON.stringify({ error: e.message }))
    }
  `

  return JSON.parse(execFileSync(process.execPath, ['-e', script], { cwd, encoding: 'utf8' }))
}

const createProject = (tsconfig) => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'eslint-plugin-smarthr-')))
  const write = (file, content = '') => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
    fs.writeFileSync(path.join(dir, file), content)
  }

  write('package.json', '{}')
  write('index.ts', `export * from './src/components/Button'`)
  write('src/components/Button/index.ts', `export { Button } from './Button'`)
  write('src/components/Button/Button.tsx', `export const Button = () => null`)
  write('src/pages/Page.tsx')
  write('src/index.ts', `export * from './components/Button'`)
  write('test/page.test.ts')

  if (tsconfig) {
    write('tsconfig.json', JSON.stringify(tsconfig))
  }

  return dir
}

describe('libs/common', () => {
  const projects = {
    noTsconfig: createProject(),
    noPaths: createProject({ compilerOptions: {} }),
    withPaths: createProject({ compilerOptions: { paths: { '@/*': ['./src/*'] } } }),
  }

  afterAll(() => {
    Object.values(projects).forEach((dir) => fs.rmSync(dir, { recursive: true, force: true }))
  })

  const pageFile = (dir) => path.join(dir, 'src/pages/Page.tsx')
  const testFile = (dir) => path.join(dir, 'test/page.test.ts')

  describe.each([
    ['tsconfig.json が無い場合', 'noTsconfig'],
    ['compilerOptions.paths が無い場合', 'noPaths'],
  ])('%s', (_, key) => {
    it('tsconfig.json を必要としないルールだけを利用していれば、プラグインを読み込める', () => {
      const result = lintInDirectory(projects[key], {
        rules: { 'smarthr/best-practice-for-date': 'error' },
        filename: pageFile(projects[key]),
        code: `const a = 1`,
      })

      expect(result).toEqual({ messages: [] })
    })

    it('require-barrel-import は、相対パスのimportを検査できる', () => {
      const result = lintInDirectory(projects[key], {
        rules: { 'smarthr/require-barrel-import': 'error' },
        filename: pageFile(projects[key]),
        code: `import { Button } from '../components/Button/Button'`,
      })

      expect(result.error).toBeUndefined()
      expect(result.messages).toHaveLength(1)
      expect(result.messages[0]).toMatch(/src\/components\/Button/)
    })

    it('require-barrel-import は、バレル経由のimportをエラーにしない', () => {
      const result = lintInDirectory(projects[key], {
        rules: { 'smarthr/require-barrel-import': 'error' },
        filename: pageFile(projects[key]),
        code: `import { Button } from '../components/Button'`,
      })

      expect(result).toEqual({ messages: [] })
    })

    it('require-barrel-import は、root dirで探索を打ち切らず、共通の親ディレクトリの手前まで探索する', () => {
      const result = lintInDirectory(projects[key], {
        rules: { 'smarthr/require-barrel-import': 'error' },
        filename: testFile(projects[key]),
        code: `import { Button } from '../src/components/Button/Button'`,
      })

      expect(result.error).toBeUndefined()
      expect(result.messages).toHaveLength(1)
      expect(result.messages[0]).toContain(path.join(projects[key], 'src/index.ts'))
    })

    it('require-barrel-import は、解決できないPath aliasのimportを検査の対象外にする', () => {
      const result = lintInDirectory(projects[key], {
        rules: { 'smarthr/require-barrel-import': 'error' },
        filename: pageFile(projects[key]),
        code: `import { Button } from '@/components/Button/Button'`,
      })

      expect(result).toEqual({ messages: [] })
    })

    it.each(['format-import-path', 'no-import-other-domain'])('%s は、有効にするとエラーになる', (ruleName) => {
      const result = lintInDirectory(projects[key], {
        rules: { [`smarthr/${ruleName}`]: ['error', ruleName === 'format-import-path' ? { format: { all: 'relative' } } : { allowedImports: {} }] },
        filename: pageFile(projects[key]),
        code: `import { Button } from '../components/Button'`,
      })

      expect(result.error).toMatch(key === 'noTsconfig' ? /tsconfig\.json を設置してください/ : /compilerOptions\.paths に/)
    })
  })

  describe('compilerOptions.paths がある場合', () => {
    it('require-barrel-import は、Path aliasのimportも検査できる', () => {
      const result = lintInDirectory(projects.withPaths, {
        rules: { 'smarthr/require-barrel-import': 'error' },
        filename: pageFile(projects.withPaths),
        code: `import { Button } from '@/components/Button/Button'`,
      })

      expect(result.error).toBeUndefined()
      expect(result.messages).toHaveLength(1)
      expect(result.messages[0]).toMatch(/@\/components\/Button/)
    })

    it('require-barrel-import は、root dirで探索を打ち切る', () => {
      const result = lintInDirectory(projects.withPaths, {
        rules: { 'smarthr/require-barrel-import': 'error' },
        filename: testFile(projects.withPaths),
        code: `import { Button } from '../src/components/Button/Button'`,
      })

      expect(result.error).toBeUndefined()
      expect(result.messages).toHaveLength(1)
      expect(result.messages[0]).toMatch(/@\/components\/Button\/index\.ts/)
      expect(result.messages[0]).not.toMatch(/src\/index\.ts/)
    })

    it.each(['format-import-path', 'no-import-other-domain'])('%s を有効にできる', (ruleName) => {
      const result = lintInDirectory(projects.withPaths, {
        rules: { [`smarthr/${ruleName}`]: ['error', ruleName === 'format-import-path' ? { format: { all: 'relative' } } : { allowedImports: {} }] },
        filename: pageFile(projects.withPaths),
        code: `import { Button } from '../components/Button'`,
      })

      expect(result.error).toBeUndefined()
    })
  })
})
