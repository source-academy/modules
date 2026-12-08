# Using the Development Server

> [!WARNING] Archived
> The legacy development server has moved to `src/archive/devserver`. It is no longer installed as a Yarn workspace or run in CI.
> Use [the frontend](../3-frontend) for current module development. The remaining sections describe the archived implementation.

The Development Server (or devserver, for short) is a lightweight version of the frontend that provides developers with a copy of the Source Academy playground so
that they can run their bundle code and see the actual graphic interface of their tabs.

There are many features absent from the devserver (such as assessments). If you need to test your bundles and tabs with those features, you will
need to test with the frontend instead.

The REPL provided by the devserver will display output as seen by cadets. Detailed error information can be found
in the browser console (as well as any `console.log` calls made by your code).

## Hot-Reload Mode

By default, the dev server is in hot reload mode. This means the dev server can detect changes as they are being made
and automatically reload the displayed tab without requiring a refresh of the page or for the user to rerun code.

> [!IMPORTANT] Working with Bundles in Hot-Reload Mode
>
> Tabs depend on bundles in 1 of 2 ways:
>
> - Javascript dependency (i.e if you import from `@sourceacademy/bundle-curve`)
> - Source dependency (i.e. if the bundle was imported and evaluated through `js-slang`)
>
> Vite can detect changes for Javascript dependencies, but if your tab imports your bundle through `js-slang` as well
> then you will need to rebuild your bundle for the new version to be loaded by `js-slang`.

## Compiled Mode

In this mode, the dev server can only detect the changes you've made **after** you've compiled your tab or bundle.
Should you wish to test the compiled versions instead of the raw Typescript source, you can switch the dev server
to compiled mode by following the steps below:

1. Click on the settings button:
![](./step1.png)

2. Switch to compiled mode
![](./step2.png)

> [!WARNING]
>
> When switching between modes, you will need to re-run code for the different version of the tab/bundle to be loaded.

If need be, you can use the the textbox to customize which server to load modules from. You may have to rerun your code
after switching this setting for the server to load the asset you've selected.

> [!IMPORTANT] Working with Bundles in Compiled Mode
>
> The limitations for hot-reload mode also apply to compiled mode, but you must recompile and rebuild your bundle
> before rebuilding your tab, following which, you can then rerun your code to see the changes in effect.
