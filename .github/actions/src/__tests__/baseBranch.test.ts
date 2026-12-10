import { afterEach, describe, expect, test, vi } from 'vitest';
import { getBaseBranch } from '../baseBranch.js';

describe(getBaseBranch, () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('uses the branch the pull request targets', () => {
    vi.stubEnv('GITHUB_BASE_REF', 'master');
    expect(getBaseBranch()).toEqual('master');
  });

  test('falls back to main outside a pull request', () => {
    vi.stubEnv('GITHUB_BASE_REF', '');
    expect(getBaseBranch()).toEqual('main');
  });
});
