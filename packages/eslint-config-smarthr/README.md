# eslint-config-smarthr

[![npm version](https://badge.fury.io/js/eslint-config-smarthr.svg)](https://badge.fury.io/js/eslint-config-smarthr)

A sharable ESLint config for SmartHR.
This is intended to use at a project for React + TypeScript.

## Install

```sh
pnpm add --dev eslint typescript react // install peerDependencies
pnpm add --dev eslint-config-smarthr
```

## How to use

Add a following `eslint.config.mjs` in your project.

```js
import smarthr from 'eslint-config-smarthr'

export default [
  ...smarthr,
  {
    // your project's configuration
  },
]
```

### Rules moved to smarthr-ui

The rules that depend on smarthr-ui components have been moved to smarthr-ui. `eslint-plugin-smarthr` keeps the rules of the same names (`smarthr/xxx`) only to guide the migration, and they always report an error when they run. This config enables them so that you can notice the migration.

- If your project uses smarthr-ui, add the recommended config that smarthr-ui provides **after** this config. It also turns off the guide rules (if you put it before this config, the guide rules stay enabled). See [smarthr-ui/eslint](https://github.com/kufu/smarthr-ui/tree/master/packages/smarthr-ui/eslint) for details.

  ```js
  import smarthr from 'eslint-config-smarthr'
  import smarthrUi from 'smarthr-ui/eslint'

  export default [...smarthr, smarthrUi.configs.recommended]
  ```

- If your project does not use smarthr-ui, add `withoutSmarthrUi` to turn off the guide rules.

  ```js
  import smarthr, { withoutSmarthrUi } from 'eslint-config-smarthr'

  export default [...smarthr, withoutSmarthrUi]
  ```

Run `eslint`!

```sh
pnpm eslint src
```

If you want to lint TypeScript files including `.tsx`, you can use `--ext` option ESLint has.

```sh
pnpm eslint --ext .ts,.tsx src
```
