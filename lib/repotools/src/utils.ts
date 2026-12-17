import fs from 'fs/promises';
import pathlib from 'path';
import util from 'util';
import { bundlesDir, tabsDir } from './getGitRoot.js';
import type { Severity } from './types.js';

export type AwaitedReturn<T extends (...args: any[]) => Promise<any>> = Awaited<ReturnType<T>>;

/**
 * Check if the given object is a severity value.
 */
export function isSeverity(obj: unknown): obj is Severity {
  if (typeof obj !== 'string') return false;

  return obj === 'error' || obj === 'warn' || obj === 'success';
}

/**
 * Returns the more severe of two severity values.
 * @param lhs the first severity
 * @param rhs the second severity
 * @returns the more severe value
 */
export function compareSeverity(lhs: Severity, rhs: Severity): Severity {
  switch (lhs) {
    case 'success':
      return rhs;
    case 'warn':
      return rhs === 'error' ? 'error' : 'warn';
    case 'error':
      return 'error';
  }
}

/**
 * Returns the highest severity produced by mapping the supplied items.
 * @param items the items to evaluate
 * @param mapper the function that assigns each item a severity
 * @returns the highest severity, or success for an empty array
 */
export function findSeverity<T>(items: T[], mapper: (each: T) => Severity): Severity {
  let output: Severity = 'success';

  for (const item of items) {
    const severity = mapper(item);
    output = compareSeverity(output, severity);
    if (output === 'error') return 'error';
  }

  return output;
}

export const divideAndRound = (n: number, divisor: number) => (n / divisor).toFixed(2);

export function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return util.types.isNativeError(error);
}

/**
 * Maps items concurrently and waits for all results.
 * @param items the items to map
 * @param mapper the asynchronous mapping function
 * @returns the mapped values in input order
 */
export function mapAsync<T, U>(items: T[], mapper: (item: T, index: number) => Promise<U>) {
  return Promise.all(items.map(mapper));
}

/**
 * Maps items concurrently and flattens the resulting arrays.
 * @param items the items to map
 * @param mapper the asynchronous function returning an array for each item
 * @returns the flattened results in input order
 */
export async function flatMapAsync<T, U>(items: T[], mapper: (item: T, index: number) => Promise<U[]>) {
  const results = await Promise.all(items.map(mapper));
  return results.flat();
}

/**
 * Filters items with an asynchronous predicate, preserving their order.
 * @param items the items to filter
 * @param filter the asynchronous predicate
 * @returns the matching items in input order
 */
export async function filterAsync<T>(items: T[], filter: (item: T, index: number) => Promise<boolean>): Promise<T[]> {
  const results = await Promise.all(items.map(filter));

  return items.reduce((res, item, i) => results[i] ? [...res, item] : res, [] as T[]);
}

/**
 * Finds the enclosing bundle or tab by checking parent package definitions.
 * Returns its kind and name, or null if none is found.
 * @param directory the directory to inspect
 * @returns the enclosing bundle or tab kind and name, or null
 */
export async function isBundleOrTabDirectory(directory: string) {
  const RE = /^@sourceacademy\/(bundle|tab)-(.+)$/u;

  async function recurser(directory: string): Promise<['bundle' | 'tab', string] | null> {
    try {
      const packageJson = JSON.parse(await fs.readFile(pathlib.join(directory, 'package.json'), 'utf-8'));
      const match = RE.exec(packageJson.name);

      if (match) {
        const [, type, name] = match;
        return [type as 'bundle' | 'tab', name];
      }
    } catch (error) {
      if (!isNodeError(error) || error.code !== 'ENOENT') throw error;
    }

    if (directory === bundlesDir || directory === tabsDir) return null;
    const parentDir = pathlib.resolve(directory, '..');
    return recurser(parentDir);
  }

  return recurser(directory);
}

type DeconstructRecord<T extends Record<string | symbol | number, unknown>> = {
  [K in keyof T]: [K, T[K]]
}[keyof T];

/**
 * Returns object entries with their key and value types preserved.
 * @param obj the object to inspect
 * @returns its enumerable string-keyed entries
 */
export function objectEntries<T extends Record<string | symbol | number, unknown>>(obj: T) {
  return Object.entries(obj) as DeconstructRecord<T>[];
}

/**
 * Returns object values with their value type preserved.
 * @param obj the object to inspect
 * @returns its enumerable string-keyed values
 */
export function objectValues<T>(obj: Record<string | symbol | number, T>): T[] {
  return Object.values(obj);
}

export function objectKeys<T extends string | symbol | number>(obj: Record<T, unknown>) {
  return Object.keys(obj) as T[];
}

type ArrayOfLength<T extends number, U = unknown, V extends U[] = []> =
  V['length'] extends T ? V : ArrayOfLength<T, U, [...V, U]>;

export function arrayIsLength<T extends number>(obj: unknown, length: T): obj is ArrayOfLength<T> {
  return Array.isArray(obj) && obj.length === length;
}

/**
 * Converts a path to POSIX form, mapping Windows drive letters to root directories.
 * Leaves absolute POSIX paths unchanged.
 * @param p the path to convert
 * @returns the path with POSIX separators and any drive letter mapped to a root directory
 */
export function convertToPosixPath(p: string) {
  if (p.startsWith('/')) {
    // Assume that this is already a posix path
    return p;
  }

  const { root } = pathlib.parse(p);
  const pathArgs = p.split(pathlib.sep);

  if (root.endsWith(':\\')) {
    // This is a Windows path with a drive letter
    const driveLetter = p[0];
    return pathlib.posix.join('/', driveLetter, ...pathArgs.slice(1));
  }

  return pathlib.posix.join(...pathArgs);
}

/**
 * Returns `true` if both paths refer to the same location.
 */
export function isSamePath(lhs: string, rhs: string) {
  const relpath = pathlib.relative(lhs, rhs);
  return relpath === '';
}
