/**
 * Shared color conversion functions for bundles and tabs.
 * @module Colors
 * @title Colors
 */

import { EvaluatorParameterTypeError, EvaluatorRuntimeError } from '@sourceacademy/conductor/common';

/**
 * Converts a color hex value string to its red, green and blue components, each normalized to
 * between 0 and 1. The leading `#` is optional.
 * @returns Tuple of three numbers representing the R, G and B components
 */
export function hexToColor(hex: string, func_name?: string): [r: number, g: number, b: number] {
  func_name = func_name ?? hexToColor.name;

  if (typeof hex !== 'string') {
    throw new EvaluatorParameterTypeError(func_name, undefined, 'string', hex);
  }

  const groups = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/iu.exec(hex);

  if (!groups) {
    throw new EvaluatorRuntimeError(`${func_name}: Invalid color hex string: ${hex}`);
  }

  return [
    parseInt(groups[1], 16) / 0xff,
    parseInt(groups[2], 16) / 0xff,
    parseInt(groups[3], 16) / 0xff
  ];
}
