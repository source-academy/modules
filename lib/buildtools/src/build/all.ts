import type { BuildResult, InputAsset, Severity } from '@sourceacademy/modules-repotools/types';
import { compareSeverity } from '@sourceacademy/modules-repotools/utils';
import type { LogLevel } from 'typedoc';
import type { PrebuildOptions } from '../prebuild/index.js';
import { runEslint, type LintResult } from '../prebuild/lint.js';
import { buildSingleBundleDocs } from './docs/index.js';
import { buildBundle, buildTab } from './modules/index.js';
import { runTypechecking, type TscResult } from './modules/tsc.js';

interface BuildAllPrebuildError {
  severity: 'error';

  tsc: TscResult | undefined;
  lint: LintResult | undefined;
}

interface BuildAllBundleResult {
  severity: Severity;
  results: BuildResult;
  docs: BuildResult;

  tsc: TscResult | undefined;
  lint: LintResult | undefined;
}

interface BuildAllTabResult {
  severity: Severity;
  results: BuildResult;

  tsc: TscResult | undefined;
  lint: LintResult | undefined;
}

export type BuildAllResult = BuildAllPrebuildError | BuildAllBundleResult | BuildAllTabResult;

/**
 * Builds a bundle and its JSON documentation, or builds a tab without module documentation.
 * @param input the bundle or tab to build
 * @param prebuild the lint and type-check options
 * @param outDir the output directory
 * @param logLevel the documentation log level
 * @returns the build result, including prebuild failures
 */
export async function buildAll(input: InputAsset, prebuild: PrebuildOptions, outDir: string, logLevel: LogLevel): Promise<BuildAllResult> {
  const [tscResult, lintResult] = await Promise.all([
    prebuild.tsc ? runTypechecking(input) : Promise.resolve(undefined),
    prebuild.lint ? runEslint(input) : Promise.resolve(undefined)
  ]);

  if (tscResult?.severity === 'error' || lintResult?.severity === 'error') {
    return {
      severity: 'error',
      lint: lintResult,
      tsc: tscResult
    };
  }

  if (input.type === 'bundle') {
    const [bundleResult, docsResult] = await Promise.all([
      buildBundle(outDir, input, false),
      buildSingleBundleDocs(input, outDir, logLevel)
    ]);

    return {
      severity: compareSeverity(bundleResult.severity, docsResult.severity),
      results: bundleResult,
      docs: docsResult,
      lint: lintResult,
      tsc: tscResult,
    };
  } else {
    const tabResult = await buildTab(outDir, input, false);
    return {
      severity: tabResult.severity,
      results: tabResult,
      lint: lintResult,
      tsc: tscResult,
    };
  }
}
