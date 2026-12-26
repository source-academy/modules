/**
 * Returns the pull request target branch, or main when GITHUB_BASE_REF is unset.
 */
export function getBaseBranch() {
  return process.env.GITHUB_BASE_REF || 'main';
}
