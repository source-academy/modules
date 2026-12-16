# Error Handling

Throw error objects so callers receive a message and a stack trace. Use Conductor's evaluator errors for failures caused by a student's program, and ordinary `Error` objects for internal failures.

## Runtime Errors

Import student-facing runtime errors from `@sourceacademy/conductor/common`:

```ts twoslash
import { EvaluatorRuntimeError } from '@sourceacademy/conductor/common';

export function foo() {
  throw new EvaluatorRuntimeError(foo.name + ': Unable to complete the operation');
}
```

A specific error can extend `EvaluatorRuntimeError` and pass its message to `super`:

```ts twoslash
import { EvaluatorRuntimeError } from '@sourceacademy/conductor/common';

export class FooRuntimeError extends EvaluatorRuntimeError {
  constructor() {
    super('Unable to complete the foo operation');
  }
}
```

Use the parameter and range errors described in [Type Safety](./4-types) when an argument is invalid. The shared library no longer re-exports interpreter error classes.

## Internal Errors

An internal invariant failure is different from invalid student input. For example, a missing channel supplied by the host is an internal wiring error:

```ts twoslash
export function requireChannel<T>(channel: T | undefined): T {
  if (channel === undefined) {
    throw new Error('The required module channel was not provided');
  }
  return channel;
}
```

An explicit check also lets TypeScript narrow the value before it is used. Bundle code should not import interpreter assertions to perform these checks.

## The `name` Property on Functions

Use the public function's name in validation errors so students can identify the call that failed. Internal validation helpers can accept that name as an argument:

```ts twoslash
import { EvaluatorParameterTypeError } from '@sourceacademy/conductor/common';

function requireString(value: unknown, funcName: string, paramName: string): asserts value is string {
  if (typeof value !== 'string') {
    throw new EvaluatorParameterTypeError(funcName, paramName, 'string', value);
  }
}

export function greet(name: string): string {
  requireString(name, greet.name, 'name');
  return 'Hello, ' + name;
}
```

`EvaluatorParameterTypeError` accepts the function name, optional parameter name, expected type description, and actual value, in that order. Pass `undefined` for the parameter name when it is not available.

The `asserts value is string` return type is a TypeScript assertion signature. It narrows the checked value after the helper returns successfully. Runtime validation is still needed even when the exported function has TypeScript annotations, because callers in an evaluated program do not pass through the TypeScript compiler.
