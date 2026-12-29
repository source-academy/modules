---
title: FAQ
---
# Frequently Asked Questions

[[toc]]

## Infrastructure

### Could you explain more on the infrastructure of the modules system? Especially regarding how the bundle and tabs communicate

> Could you perhaps explain more on the program structure? Especially on how they communicate to achieve what I need.
> And from what I currently understand,
>
> 1. `bundle/**/*.ts` is where we store all logical functions
> 2. `tabs/**/*.tsx` is where we use all the react and jsx which will be shown in the frontend

A module has a `bundle`, the functions and constants that programs can import, and optionally [tabs](../3-tabs/1-overview), which show a user interface in the side content of the frontend. The bundle runs as a module plugin and the tab as a web plugin, and they communicate over [Conductor](https://github.com/source-academy/conductor) channels. See [Flow of the Module System](../5-advanced/flow/flow).

## Set Up and Configuration

### Is it possible to be using modules served from more than one location simultaneously?

> I want to use my own modules served from `http://localhost:8022` and the official modules from `https://source-academy.github.io/modules` at the same time. Is it going to be possible?

No. The frontend reads one module directory (`modules.json`), by default `https://source-academy.github.io/modules/modules.json`. To use another one, change the feature flag `directory.modules.url` on the `/features` page of the frontend.

## Language Specifications

### Can a user on Source Academy import more than one module at once?

> Am I able to run the following code in Source?

```ts
import { function_a } from 'module_a';
import { function_b } from 'module_b';

function_a();
function_b();
```

Yes this is possible.

## Tabs

### Why is my Tab not spawning on Source Academy?

> Why is my tab not spawning on Source Academy? It is importing the functions but not spawning the tab.

* Check that your Conductor tab plugin registers its tab with the tab service and calls `showTab` when content is ready.
* Check that the feature flag `directory.modules.url` of the frontend (on its `/features` page) points to the module directory that you mean.
* Check that `modules.json` in the root folder of the modules repository contains your module and your tab and that it is spelled correctly (eg. `{ module: { tabs: [ "Tab" ] } }`).
* Refresh your browser with empty cache and hard reload.
* Build and restart your modules static server again with `yarn build` and `yarn serve`.

### How does the modules system handles css for the tabs?

> How to include css styles in the module tabs?

Currently, two options are supported.

* [Inline styles](https://www.w3schools.com/react/react_css.asp), where styles are added as an object to the react component's `style` prop
* CSS inside JavaScript (eg. [Styled Components](https://styled-components.com/))
