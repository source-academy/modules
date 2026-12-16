/* @vitest browser: false */

import { EvaluatorParameterTypeError, EvaluatorRuntimeError } from '@sourceacademy/conductor/common';
import { describe, expect, it, test } from 'vitest';
import * as funcs from '../utilities';

describe(funcs.hexToColor, () => {
  test.each([
    ['#FFFFFF', [1, 1, 1]],
    ['ffffff', [1, 1, 1]],
    ['0088ff', [0, 0.53, 1]],
    ['#000000', [0, 0, 0]],
    ['888888', [0.53, 0.53, 0.53]]
  ])('Testing %s', (c, expected) => {
    const result = funcs.hexToColor(c);
    expect(result).toHaveLength(3);
    for (let i = 0; i < expected.length; i++) {
      expect(result[i]).toBeCloseTo(expected[i]);
    }
  });

  it('throws an error when an invalid hex string is passed', () => {
    expect(() => funcs.hexToColor('GGGGGG')).toThrow(EvaluatorRuntimeError);
    expect(() => funcs.hexToColor('GGGGGG')).toThrow('hexToColor: Invalid color hex string: GGGGGG');
  });

  it('throws an error when a non-string is passed', () => {
    expect(() => funcs.hexToColor(123 as any)).toThrow(EvaluatorParameterTypeError);
    expect(() => funcs.hexToColor(123 as any)).toThrow('hexToColor: Expected string, got 123.');
  });
});
