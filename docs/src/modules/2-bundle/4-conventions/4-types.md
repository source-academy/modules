---
title: Type Safety
outline: [2, 3]
---

# Runtime Type Safety in Modules

TypeScript annotations do not validate values supplied by an evaluated program. Conductor module methods declare their argument and return types through `moduleMethod` signatures. Validate additional constraints, such as a numeric range or an opaque object's shape, inside the implementation.

Use the validation helpers and evaluator errors exported by `@sourceacademy/conductor/common`. The shared library no longer re-exports interpreter validation functions or operator wrappers.

## Parameter Type Errors

Use `EvaluatorParameterTypeError` when a value has the wrong type:

```ts twoslash
import { EvaluatorParameterTypeError } from '@sourceacademy/conductor/common';

type Sound = { duration: number };

function isSound(value: unknown): value is Sound {
  return typeof value === 'object' && value !== null &&
    'duration' in value && typeof value.duration === 'number';
}

export function requireSound(value: unknown, funcName: string): asserts value is Sound {
  if (!isSound(value)) {
    throw new EvaluatorParameterTypeError(funcName, 'sound', 'Sound', value);
  }
}
```

The constructor arguments are:

1. The name of the public function receiving the argument.
2. The parameter name, or `undefined` when it is not available.
3. A description of the expected type.
4. The actual value received.

For objects shared between bundles and tabs, an `instanceof` check may fail because the two builds contain separate class instances. See [object identity across builds](../../5-advanced/misc#instanceof-will-not-work-at-runtime).

## Number Related Errors

### `isNumberWithinRange`

This type guard checks that a value is a number within inclusive bounds. It requires an integer by default:

```ts twoslash
import { EvaluatorNumberRangeError, isNumberWithinRange } from '@sourceacademy/conductor/common';

export function requireCount(value: unknown): number {
  if (!isNumberWithinRange(value, 0, 10)) {
    throw new EvaluatorNumberRangeError(value, { min: 0, max: 10 }, requireCount.name, 'count');
  }
  return value;
}
```

Omit a bound with `undefined`. Set the fourth argument to `false` to allow non-integer numbers:

```ts twoslash
import { isNumberWithinRange } from '@sourceacademy/conductor/common';

export const isInteger = (value: unknown) => isNumberWithinRange(value);
export const isNonNegative = (value: unknown) => isNumberWithinRange(value, 0);
export const isAtMostTen = (value: unknown) => isNumberWithinRange(value, undefined, 10);
export const isFraction = (value: unknown) => isNumberWithinRange(value, 0, 1, false);
```

### `assertNumberWithinRange`

The assertion helper throws a Conductor error when validation fails and narrows the value when it succeeds. Its second argument is the public function name:

```ts twoslash
import { assertNumberWithinRange } from '@sourceacademy/conductor/common';

export function requireFraction(value: unknown): number {
  assertNumberWithinRange(value, requireFraction.name, 0, 1, false, 'fraction');
  return value;
}
```

### `EvaluatorNumberRangeError`

For custom validation, construct the error with the actual value, a range options object, the function name, and an optional parameter name. The options are `min`, `max`, and `integer`; `integer` defaults to `true`.

The predicate and assertion helpers use positional bounds. They do not accept the old interpreter's options-object overload.

## Arrays and Tuples

Validate an array before destructuring it. This gives the student a useful error instead of a JavaScript failure while accessing its elements:

```ts twoslash
import { assertTupleOfLength, EvaluatorParameterTypeError } from '@sourceacademy/conductor/common';

export function firstString(value: unknown): string {
  assertTupleOfLength(value, 2, firstString.name, 'pair');
  const [first] = value;
  if (typeof first !== 'string') {
    throw new EvaluatorParameterTypeError(firstString.name, 'pair[0]', 'string', first);
  }
  return first;
}
```

`isTupleOfLength` is the boolean version. A length check does not establish the types of the elements; validate those separately.

## Type Safety for Functions

### Native JavaScript Callbacks

For a native JavaScript function, `isFunctionOfLength` checks both its type and its declared parameter count. The assertion version reports an `EvaluatorCallbackError` and narrows an unknown value to a callable function:

```ts twoslash
import { assertFunctionOfLength } from '@sourceacademy/conductor/common';

export function callNativeCallback(callback: unknown): unknown {
  assertFunctionOfLength(callback, 1, callNativeCallback.name, 'unary function', 'callback');
  return callback('hello');
}
```

This check does not validate the callback's parameter or return types. JavaScript's `length` property also does not describe optional or rest parameters completely.

### Evaluator Closures

A callback from a student's program is a Conductor closure, not a native JavaScript function. Check its arity and invoke it through the evaluator's data interface:

```ts twoslash
import { DataType, type IDataHandler, type TypedValue } from '@sourceacademy/conductor/types';

export async function* callStudentCallback(
  evaluator: IDataHandler,
  callback: TypedValue<DataType.CLOSURE>,
  value: TypedValue<DataType>
): AsyncGenerator<void, TypedValue<DataType>, undefined> {
  await evaluator.closure_arity_assert(callback, 1);
  return yield* evaluator.closure_call_unchecked(callback, [value]);
}
```

Use `closure_call` when the return type must also be checked, and `closure_call_unchecked` when the result may have any data type. Both are generators, so delegate with `yield*`.

Declare module function signatures through Conductor's module API. Do not wrap them with the removed `wrapFunction` or call student callbacks through interpreter operator helpers. See [Conductor interoperability](../../5-advanced/conductor-interop/conductor-interop) for the value and closure contracts.
