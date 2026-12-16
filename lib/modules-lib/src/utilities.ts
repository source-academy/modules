/**
 * Common utility functions that can be used across bundles and tabs
 * @module Utilities
 * @title Utilities
 */

export { hexToColor } from './colors';

/**
 * Converts an angle in degrees into radians
 * @param degrees Angle in degrees
 * @returns Angle in radians
 */
export function degreesToRadians(degrees: number): number {
  return (degrees / 360) * (2 * Math.PI);
}

/**
 * Converts an angle in radians into degrees
 * @param radians Angle in radians
 * @returns Angle in degrees
 */
export function radiansToDegrees(radians: number): number {
  return radians / Math.PI * 180;
}

/**
 * Converts a hue value in [0,1) into an RGB triple in [0,255].
 *
 * @param hue hue around the colour wheel, where 0 and 1 both map to red
 * @returns [r, g, b] values between 0 and 255
 */
export function hueToRgb(hue: number): [r: number, g: number, b: number] {
  const h = (hue % 1 + 1) % 1;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const q = 1 - f;

  switch (i) {
    case 0: return [255, Math.floor(f * 255), 0];
    case 1: return [Math.floor(q * 255), 255, 0];
    case 2: return [0, 255, Math.floor(f * 255)];
    case 3: return [0, Math.floor(q * 255), 255];
    case 4: return [Math.floor(f * 255), 0, 255];
    default: return [255, 0, Math.floor(q * 255)];
  }
}
