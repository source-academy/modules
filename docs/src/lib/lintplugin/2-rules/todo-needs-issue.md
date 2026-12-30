# `todo-needs-issue`

This rule requires an issue number in `TODO` and `FIXME` comments, so that the work they describe is tracked.

A comment is reported if a line of it starts with `TODO` or `FIXME` without an issue number, or if it contains `TODO:` or `FIXME:`.

## ✅ Examples of **correct** code for this rule

```ts
// TODO(#123): handle empty lists
/* FIXME(#42): wrong for negative numbers */
// see the TODO above
```

## ❌ Examples of **incorrect** code for this rule

```ts
// TODO
// FIXME: wrong for negative numbers
// Handle empty lists, TODO: later
```
