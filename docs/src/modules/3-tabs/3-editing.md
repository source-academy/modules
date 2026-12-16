# Editing an Existing Tab

This page contains instructions for modifying an existing tab. If you are creating a new tab from scratch, refer to [these](./2-creating) instructions instead.

## Installing Dependencies

To install **only** the dependencies required by the tab you are modifying, use the command below:

```sh
yarn workspaces focus @sourceacademy/tab-[desired tab]
```

> [!TIP]
> You may require functionalities from the root package, or other packages from this repository.
> It is possible to focus multiple workspaces at once:
>
> ```sh
> yarn workspaces focus @sourceacademy/tab-[desired tab] @sourceacademy/modules
> ```

## Adding Dependencies

Your tab may need other Javascript packages. To add a dependency to your tab, run the command below:

```sh
yarn add [dependency]
```

If the dependency does not need to be present during runtime, then use:

```sh
yarn add --dev [dependency]
```

This adds the dependency to `devDependencies` instead.

> [!WARNING]
> You should only run this command in the directory of your tab. Otherwise, the dependency will end up being added to the
> root repository.

> [!NOTE]
> There are certain dependencies that are common to all tab (like `react`). When adding such a dependency, remember to add the exact version
> specified in the root repository `package.json`:
>
> ```sh
> yarn add react@^19.0.0
> ```
>
> You can also use the command `yarn constraints`  to check if you have incorrectly specified the version of a dependency. You can view all
> constraints [here](../../repotools/5-yarn).

> [!NOTE]
> When adding dependencies that originate from the repository (e.g `@sourceacademy/modules-lib`), use `workspace:^` as the given version:
>
> ```sh
> yarn add @sourceacademy/modules-lib@workspace:^
> ```

You can also add the dependency directly by modifying your `package.json`:

```jsonc {4}
{
  "name": "@sourceacademy/tab-Tab0",
  "dependencies": {
    "es-toolkit": "^1.44.0"
  }
}
```

If you do so, remember to run your installation command (same as the one above) to update the lockfile.

## React/UI Components

Tabs are written using the React (JSX) syntax. In React, each UI element is referred to as a "component". Documentation on how to use React can be found [here](https://react.dev). Where possible,
you should aim to write components using the functional syntax.

::: details Functional vs Class Components
Traditionally, React's functional components could not be "stateful". If a component needed to store state, it had to be written as a [class component](https://react.dev/reference/react/Component).

With the introduction of [hooks](https://react.dev/reference/react/hooks) in React 16, functional components could now be stateful and became the go-to method for writing React components. Officially, React now considers class components a legacy API and
all new code should be written using the functional style.

Within this repository, many of the tabs were written before the introduction and widespread use of functional components. Regardless, you should be designing your components using the functional component syntax where possible.
:::

Source Academy's frontend was designed using the [Blueprint UI library](https://blueprintjs.com). To ensure visual consistency, SA Module Tabs also make use of components and styling from this library.

If you need a specific kind of functionality (like a [button](https://blueprintjs.com/docs/versions/5/#core/components/buttons) or a [textbox](https://blueprintjs.com/docs/versions/5/#core/components/text-area)), you should check if this library contains a
component that performs the functions that you need before either installing a new package or writing the component yourself.

::: details The 'Automatic' JSX Transform
JSX Transforms describe what compilers should do with TSX/JSX syntax.

React 17 [introduced](https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html) a new "automatic" transform mode. Old React code required that React be in scope (e.g. imported into the module), but this
new transform waives that requirement.

All tab code must be compiled down to regular Javascript before they can be loaded by the frontend. This is done using the new transform, indicated by the `jsx: 'react-jsx'` option
in the root `tsconfig.json` used by tabs. `esbuild` reads from `tsconfig.json` and retrieves this option when compiling tabs.
:::

### Components from the Common Library

There are also several React components defined under `@sourceacademy/modules-lib/tabs` that perform functions common across tabs.

You can see the documentation for these components [here](/lib/modules-lib/)

### Styles from `@blueprintjs`

Besides providing components, Blueprint also provides CSS Styles that can be attached to your own components:

```jsx
const component = <div className="bp6-dark">
  <h1 className="bp6-text-large">Hello World!</h1>
</div>;
```

You can use these styles directly instead of having to come up with your own.

Often, these styles will be prefixed with `bp` and the version number (i.e `bp6`). Take care to ensure that this prefix matches the version of Blueprint that
is in use.

## Export Interface

Use the Conductor plugin entry point shown in the [overview](./1-overview#tab-entry-point). The plugin registers a `Tab` with the injected `ITabService`; its `body` is a React element.

Keep React components separate from the plugin class so they can be rendered in tests:

```tsx twoslash [Component.tsx]
// @jsx: react-jsx
export function Component({ message }: { message: string }) {
  return <p>{message}</p>;
}
```

The plugin can pass `<Component message='Hello' />` as the registered tab body. Do not read an interpreter's debugger context from the component.

## Receiving Data from the Bundle

Subscribe to Conductor channel messages in the tab plugin. When a message arrives, update plugin-owned state and notify subscribers. A React component can use `useSyncExternalStore` to render the latest snapshot:

```tsx twoslash
// @jsx: react-jsx
import { useSyncExternalStore } from 'react';

type MessageStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => readonly string[];
};

export function MessagesTab({ store }: { store: MessageStore }) {
  const messages = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return <ul>{messages.map((message, index) => <li key={index}>{message}</li>)}</ul>;
}
```

Return the same snapshot object until the underlying messages change. When updating the store, replace the snapshot and notify its listeners. Keep the `subscribe` and `getSnapshot` functions stable across renders.

The Curve and Rune tab plugins use this pattern. Their bundle and tab exchange messages through their shared protocol files. The removed `getModuleState`, `DebuggerContext`, and `ModuleTab` APIs are not part of this contract.

## Showing and Hiding the Tab

Call `tabService.showTab(tabId)` when a channel message provides content for the tab. Call `hideTab` when the UI should no longer display it, and `unregisterTab` if the plugin removes the tab entirely. A tab's visibility should follow its plugin's state and channel messages rather than the return value of a context-dependent `toSpawn` callback.

## Cleanup

Unsubscribe channel handlers and release any timers or other resources when the plugin is destroyed. React effects that subscribe to a store should return their unsubscribe function. See [Conductor interoperability](../5-advanced/conductor-interop/conductor-interop) for more about bundle and tab communication.
