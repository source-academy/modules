# Instructions for AI agents

## Commands

Use the scripts in `package.json`, not the tools directly. The repository is a Yarn workspace of bundles (`src/bundles/*`), tabs (`src/tabs/*`), libraries (`lib/*`) and the documentation server (`docs`). The Node version is in `.node-version`.

* One package: `yarn workspace @sourceacademy/bundle-curve run test` (likewise `lint`, `tsc` and `build`; tabs are `@sourceacademy/tab-<Name>`).
* Everything: `yarn lint:all`, `yarn test:all`, `yarn tsc:all`, `yarn build:modules`. `yarn build:docs` builds the documentation.
* There is no Prettier: style is enforced by ESLint (`@stylistic`), so `lint` is also the format check.
* In a git worktree, run `yarn install` there first.

## Comments

* Write no comment by default. Add one only to say why: a constraint, a non-obvious decision, a workaround, an invariant, or a trap.
* Never say what the code already says. Never tell history: no issue or pull request numbers (a TODO is the exception, below), review findings, "used to" or "previously". That belongs in the commit message and the pull request.
* No commented-out code. Delete it; git remembers.
* A TODO links an issue: `TODO(#123): ...`. This is the one place for an issue number in a comment, because the link is what keeps the TODO from rotting.
* When you change or delete code, fix or delete the comments about it.
* The comments on what a bundle exports (its `index.ts` and the functions it exposes) are the module documentation that students read: the documentation build (`yarn build:docs`, TypeDoc) is made from them. Trim them, do not strip them, and keep the parameter and return descriptions.
* Generated, never hand-edited: `build/` (not committed).
* Leave alone when cleaning up comments: `src/archive`, the archived bundles and tabs.
* To clean up existing comments, follow the guide <https://docs.sourceacademy.org/developer/comment-cleanup> (source: `app/developer/comment-cleanup.md` in the `docs` repository).
