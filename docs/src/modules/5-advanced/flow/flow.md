# Flow of the Module System

Source programs run in a [Conductor](https://github.com/source-academy/conductor) evaluator, a web worker that the frontend starts. The evaluator (for example `js-slang`) and the modules never share memory with the frontend; they talk over Conductor channels.

```mermaid
sequenceDiagram
  participant F as Frontend (host)
  participant E as Evaluator (web worker)
  participant D as Module directory
  participant B as Bundle (module plugin)
  participant T as Tab (web plugin)

  F->>E: Run the program
  E->>E: Parse, check, find the import nodes
  E->>F: Request the module "curve"
  F->>D: Fetch modules.json
  D-->>F: Bundle and tab locations
  F->>B: Load the bundle
  B-->>E: Exports, as typed values over a channel
  E->>E: Run the program with the imports
  F->>T: Load the tab, passing the tab service
  T-->>F: Register the tab with the tab service
  F->>F: Show the tab in the side content
```

## Running a program

1. The program is written in an editor on the Source Academy frontend (for example in the playground). The frontend sends it to a Conductor evaluator running in a web worker.
2. The evaluator parses the code into an [Abstract Syntax Tree (AST)](https://en.wikipedia.org/wiki/Abstract_syntax_tree) and checks it for syntax errors and other logical errors.
3. It then analyzes the import nodes of the program and determines which Source Modules to load.
4. For each module, the evaluator asks the host to load it. The host looks the module up in the module directory (`modules.json`), which lists where each bundle and its tabs are served from.
5. The host loads the bundle as a module plugin. Code in the bundle that initializes the module runs at this point.
6. The bundle's exports reach the evaluator as typed values over a Conductor channel (see [Conductor interoperability](../conductor-interop/conductor-interop)), and the evaluator makes them available to the program as imports.
7. The evaluator runs the program.

## In the Frontend

Tabs are web plugins, loaded by the frontend next to the bundle. The frontend constructs each tab plugin with a tab service, and the tab registers its React content with it (see [tab entry points](../../3-tabs/1-overview#tab-entry-point)). The frontend shows the registered tabs in the side content of the workspace.

Each evaluator has its own tab service. The frontend forwards tab registrations to the side content only while that evaluator is the one currently in use, so an evaluator that is prepared in the background does not replace the tabs of the running one.

## Runtime design decisions

Keep DOM, WebGL, camera and browser audio access in tabs: bundles run in a worker where those APIs
are unavailable. Bundles send commands or data to the tab instead of manipulating its rendered objects.
See [tab entry points](../../3-tabs/1-overview#tab-entry-point) for registration and lifecycle details.

Use RPC for occasional operations. For frequent updates, such as video frames and robot transforms,
use a dedicated channel with transferable buffers to avoid copying each payload through RPC.

Treat evaluator teardown separately from completion of work already dispatched to the tab. The Sound
tab releases the microphone during teardown but lets dispatched audio finish before closing its audio
context. Stopping playback immediately could silence audio as the program finishes.

State that must survive runs needs a lifetime longer than a plugin instance. The Matrix tab stores
its grid on `globalThis` because the host invokes the tab bundle's wrapper again on each run,
recreating its module-level bindings.
