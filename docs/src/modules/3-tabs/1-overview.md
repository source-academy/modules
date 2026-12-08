# Overview of Tabs

A Module's Tab(s) enables a modules to provide an interactive interface to users. Tabs are written in TSX (Typescript React) and are designed to
be used with the [frontend](https://github.com/source-academy/frontend).

## Tab Directory Structure Overview

The typical tab directory structure is shown below.

```dirtree
name: TabName
children:
  - index.tsx
  - tsconfig.json
  - package.json
```

Alternatively, should you wish to use a `src` folder:

```dirtree
name: TabName
children:
  - name: src
    children:
      - index.tsx
      - component.tsx
  - tsconfig.json
  - package.json
```

> [!NOTE]
> The name of the root folder will be the name of the tab

Tabs also support testing (using both `.ts` and `.tsx` extensions):

```dirtree
name: TabName
children:
  - name: src
    children:
      - name: __tests__
        children:
          - name: index.test.tsx
            comment: You can use a tsx file
          - name: index.test.ts
            comment: Or a regular ts file
      - index.tsx
      - component.tsx
  - tsconfig.json
  - package.json
```

The name of the tab is what you should refer to the tab as in its parent bundle's manifest:

```json
{
  "tabs": ["TabName"]
}
```

## Tab Entry Point

The entry point is either `index.tsx` or `src/index.tsx`. A Conductor tab exports a plugin class that registers its React content with the frontend's tab service:

```tsx twoslash [Example/src/index.tsx]
// @jsx: react-jsx
import type { ITabService } from '@sourceacademy/common-tabs';
import { checkIsPluginClass, type IChannel, type IConduit, type IPlugin } from '@sourceacademy/conductor/conduit';

function ExampleTab() {
  return <p>Hello from the module!</p>;
}

export default class ExampleTabPlugin implements IPlugin {
  readonly id = 'example-web';
  static readonly channelAttach = [];

  constructor(_conduit: IConduit, _channels: IChannel<any>[], tabService: ITabService) {
    tabService.registerTab({
      id: 'example-tab',
      label: 'Example',
      iconName: 'build',
      body: <ExampleTab />
    });
  }
}
checkIsPluginClass(ExampleTabPlugin);
```

The host supplies the tab service when it constructs the plugin. Keep the plugin's identifier consistent with the web-plugin configuration used by the parent bundle.

The legacy `@sourceacademy/tab-type` lint rule checks simple object definitions. For a Conductor plugin entry point, disable that rule locally as the existing Curve and Rune plugins do.

## Tab Definition

The `Tab` type from `@sourceacademy/common-tabs` describes content registered with the service:

```tsx twoslash
// @jsx: react-jsx
import type { Tab } from '@sourceacademy/common-tabs';

export const tab = {
  id: 'example-tab',
  label: 'Example',
  iconName: 'build',
  body: <p>Module output</p>,
  disabled: false
} satisfies Tab;
```

### `body`

The body is a React element, or `null`. Render a component that receives its data as props or subscribes to plugin-owned state. It does not receive an interpreter debugger context.

### `label`

A string containing the tab's display label.

### `iconName`

The name of the Blueprint icon to display. Refer to the [Blueprint icons](https://blueprintjs.com/docs/#icons) for available names.

### Visibility

Register a tab once with `registerTab`, show it with `showTab(tabId)`, and hide it with `hideTab(tabId)`. For a tab that depends on module output, show it when the plugin receives the relevant channel message.

## Receiving Data from the Bundle

Bundles and tabs communicate through Conductor channels. A tab plugin declares its channels in `channelAttach` and subscribes to the channels supplied to its constructor. Store incoming messages in the plugin and notify the React component when that state changes.

This replaces the old pattern of reading a bundle's interpreter module context through `getModuleState`. See [editing tabs](./3-editing#receiving-data-from-the-bundle) for a React subscription example and [Conductor interoperability](../5-advanced/conductor-interop/conductor-interop) for the shared value contracts.

## Simple Tab Definitions

The `defineTab` compatibility helper remains available for simple definitions such as the Repeat example. Its callbacks take no arguments:

```tsx twoslash
// @jsx: react-jsx
import { defineTab } from '@sourceacademy/modules-lib/tabs/utils';

export default defineTab({
  toSpawn: () => true,
  body: () => <p>A simple tab</p>,
  label: 'Example',
  iconName: 'build'
});
```

This helper checks an object's shape; it does not register a Conductor plugin or supply evaluator state. Use the plugin entry point above for channel-driven tabs.

## Tab Evaluation

A single tab can display multiple outputs. For example, the Curve tab accumulates messages and renders all received curves in one tab. Keep that state in the plugin or a React store, and release channel subscriptions in the plugin's `destroy` method.
