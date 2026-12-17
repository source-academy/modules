/**
 * The `repeat` module provides functions for repeated function application.
 *
 * Use {@link !repeat} to create a function that adds 1 three times:
 *
 * ```js
 * import { repeat } from 'repeat';
 *
 * const add_three = repeat(x => x + 1, 3);
 * display(add_three(10)); // 13
 * ```
 *
 * @author Loh Xian Ze, Bryan
 * @author Tang Xin Kye, Marcus
 * @module repeat
 */

import type { IChannel, IConduit } from '@sourceacademy/conductor/conduit';
import { BaseModulePlugin, moduleMethod } from '@sourceacademy/conductor/module';
import type { IInterfacableEvaluator } from '@sourceacademy/conductor/runner';
import { DataType, type TypedValue } from '@sourceacademy/conductor/types';

import { repeat as repeat_func, repeat_apply as repeat_apply_func, thrice as thrice_func, twice as twice_func } from './functions';

export default class RepeatModulePlugin extends BaseModulePlugin {
  id = 'repeat';
  override exportedNames = ['repeat', 'repeat_apply', 'twice', 'thrice'] as const;
  static override channelAttach = [];
  constructor(conduit: IConduit, channels: IChannel<any>[], evaluator: IInterfacableEvaluator) {
    super(conduit, channels, evaluator);
  }
  /**
   * Returns a function that applies func n times, passing each result to the next call.
   * @example
   * ```
   * const plusTen = repeat(x => x + 2, 5);
   * plusTen(0); // Returns 10
   * ```
   * @param func the function to be repeated
   * @param n a non-negative integer specifying the number of applications
   * @returns the new function that has the same effect as func repeated n times
   */
  @moduleMethod([DataType.CLOSURE, DataType.NUMBER], DataType.CLOSURE)
  async* repeat(func: TypedValue<DataType.CLOSURE>, n: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, unknown> {
    return yield* repeat_func(this.evaluator, func, n);
  }

  /**
   * Applies the specified function to a value n times, threading the result of each
   * application into the next.
   * @example
   * ```
   * repeat_apply(x => x + 2, 5, 0); // Returns 10
   * ```
   * @param func the function to be applied
   * @param n the number of times to apply the function
   * @param x the initial value
   * @returns the result of applying func to x n times
   */
  @moduleMethod([DataType.CLOSURE, DataType.NUMBER, DataType.ANY], DataType.ANY)
  async* repeat_apply(func: TypedValue<DataType.CLOSURE>, n: TypedValue<DataType.NUMBER>, x: TypedValue<DataType>): AsyncGenerator<void, TypedValue<DataType>, undefined> {
    return yield* repeat_apply_func(this.evaluator, func, n, x);
  }

  /**
   * Returns a function that applies func twice, passing the first result to the second call.
   * @example
   * ```
   * const plusTwo = twice(x => x + 1);
   * plusTwo(2); // Returns 4
   * ```
   * @param func the function to be repeated
   * @returns the new function that has the same effect as `(x => func(func(x)))`
   */
  @moduleMethod([DataType.CLOSURE], DataType.CLOSURE)
  async* twice(func: TypedValue<DataType.CLOSURE>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, unknown> {
    return yield* twice_func(this.evaluator, func);
  }

  /**
   * Returns a function that applies func three times, passing each result to the next call.
   * @example
   * ```
   * const plusNine = thrice(x => x + 3);
   * plusNine(0); // Returns 9
   * ```
   * @param func the function to be repeated
   * @returns the new function that has the same effect as `(x => func(func(func(x))))`
   */
  @moduleMethod([DataType.CLOSURE], DataType.CLOSURE)
  async* thrice(func: TypedValue<DataType.CLOSURE>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, unknown> {
    return yield* thrice_func(this.evaluator, func);
  }
}
