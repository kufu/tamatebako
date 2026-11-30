# Contributing Guide

## For Contributors

Thank you for your contribution!

### Before opening a pull request or issue

Using AI tools to help you write code or file an issue is fine, but you must
be able to explain what you're proposing, why it's needed, and how it fits
with the existing design and conventions of the package you're changing.
Pull requests and issues that appear to be AI-generated without that
understanding, or that don't account for the project's existing context and
conventions, may be rejected without detailed review.

If you're unsure whether your change fits with the project's direction,
consider opening an issue to discuss it first.

### Setup

This repository is a monorepo using pnpm workspace.

```sh
% cd tamatebako
% pnpm install
```

### Develop

```sh
% pnpm dev
```

### Test

```sh
% cd tamatebako
% pnpm test
% pnpm lint
```

## For Maintainers

### Merge

After you have approved a PR, please merge the PR using Squash and merge with Conventional Commits format.

### Release

We use [`release-please`](https://github.com/googleapis/release-please) to release npm packages. It opens a release PR based on conventional commit messages on `master`, and merging that PR triggers the publish to npm automatically. There is no manual release command to run.

See [README](README.md) for details, including how to release a new package.
