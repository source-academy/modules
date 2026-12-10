/**
 * The branch that the current pull request targets (`GITHUB_BASE_REF`). Changes are measured
 * against it, so nothing depends on what the default branch is called.
 */
export function getBaseBranch() {
  return process.env.GITHUB_BASE_REF || 'main';
}
