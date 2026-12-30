# Modules Overview

This page contains information regarding the overview of the Source Modules system. If you want to skip this overview, navigate to the bottom of the page
where the **next page** button is located.

## Repository Structure

```dirtree
name: modules
path: ../../../..
children:
- name: .github
  children:
  - name: actions
    comment: Source code for custom Github Actions needed by the repo
  
  - name: workflows
    comment: Directory containing Github workflow configurations

- name: build
  comment: Output directory for bundles and tabs

- name: docs
  comment: Source files for modules documentation

- name: lib
  comment: Common libraries for use throughout the repository

- name: src
  children:
  - name: archive
    comment: Archived bundles, tabs, and legacy development server
  - name: bundles
    comment: Directories containing bundles
  - name: tabs
    comment: Directories containing tabs
  - name: java
    comment: Files for java-slang

- name: eslint.config.js
  comment: ESLint configuration for the entire repository

- name: tsconfig.json
  comment: tsconfig for vitest configuration files

- name: vitest.config.ts
  comment: Root Vitest configuration for the entire repository

- name: yarn.config.cjs
  comment: Yarn constraints file
```

## Terminology

The module system imitates ESM Javascript, allowing the use of `import` statements to import external code into Source programs:

```ts
import { draw_connected } from 'curve';
```

> [!NOTE]
> If you're familiar with the Javascript ecosystem, you may know that there are other module formats that are in common use. Source Modules are written in the ECMAScript _(ESM)_ format (i.e using `import` and `export`). However, there are limitations. For example, top-level await is not supported.

These are the 3 main terms the project will be using to refer to the individual components of the Source Modules system. Please follow the set of definitions below to avoid any inconsistencies.

| **Term**   | **Description**                                                    | **Links**        |
| ---------- | ------------------------------------------------------------------ | ---------------- |
| **Module** | A set of **one** bundle and **zero or more** tabs.                 |                  |
| **Bundle** | The suite of functions that are provided by the module.            | [Docs](../2-bundle/1-overview/1-overview) |
| **Tab**    | A user interface used by the module.                               | [Docs](../3-tabs/1-overview)   |

## Aims

1. Decouple Source modules from the frontend and backend of Source Academy, as well as the implementation of Source language, enhancing the flexibility of Source modules.
2. Optionally render interactive user interfaces for students to use with Source Academy to enhance their learning experience.
3. Allow ease of collaboration and promotes contribution to the modules ecosystem without a steep learning curve.

## Motivation

The project was suggested by Professor Martin Henz who first proposed to include import statements in the Source Language in the `js-slang` issue [here](https://github.com/source-academy/js-slang/issues/399). This move aims to achieve 3 main things:

1. To demystify module loading for students. Source would be in line with other programming languages where imported functionality is explicitly named in programs.
2. To simplify the Source Academy user interface. There will no longer be a need for a “library” menu.
3. To simplify Source implementation tools. Imported names will all be explicitly mentioned in the Source program.

A program imports the names that it uses from a module:

```ts
import { heart, sail, show, stack } from 'rune';

show(stack(heart, sail));
```
