---
title: On Pull Request
---

# The Pull Request Workflow

The main Github Action that runs on for each pull request to verify the state of the repository consists of several separate "jobs".

This workflow makes use of `matrix` strategy to run the tasks in parallel where possible.

## 1. `find-packages`

This job executes first, using the [Information Action](./1-actions.md#information-action-infoactionyml). The action returns all the necessary information for the subsequent jobs to execute their tasks.

> [!INFO]
> The info action runs `git --no-pager diff master [directory]` from a package's root directory to determine if there
> are any changes in the package. Because of this, it is also necessary to run a `git fetch`.

This job does find all the packages within the repository and writes their information to the Github Actions summary. However, it will only output packages
that have changes. This is so that when the following matrix jobs execute, we avoid creating jobs that basically require a single runner to be spun up just
for it to determine that the job need not execute.

## 2. `libraries`, `bundles` and `tabs`

These three jobs are matrix jobs that run tasks for the individual packages. The job will run tests and `tsc` for the package.

This means that if the package requires `playwright` to run its tests, it will be installed during the init step.

These jobs have the `fail-fast` option set to `false`, so a single job failing doesn't mean that the rest of the jobs in the workflow get cancelled.

For libraries in particular, the job is run with both the `ubuntu-latest` and `windows-latest` OSes. This makes sure that our libraries are compatibile with both Windows and POSIX-Compliant operating systems.

## 3. `docserver`

The `docserver` job only executes if there were changes made to the modules library or the docs themselves. It doesn't deploy the docs here, so it the call to `yarn build` only serves as to way to check that the docs can be generated without errors like dead links.

The `docserver` job must be configured to execute even if no library jobs execute.

## 4. `repo-tasks`

This job consists of checking `yarn constraints` and running ESLint for the entire repository. It doesn't rely on any of the other jobs, so it runs in parallel to all of them.

## 5. `test`

The final `test` job is a summary step: it only executes if every other job that was supposed to execute did so successfully. The successful completion of this
job represents a successful execution of the entire workflow.
