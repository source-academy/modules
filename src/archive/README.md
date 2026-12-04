# Source Academy Modules Archive

This folder contains archived modules and development tooling. Their source code is retained for future reference.

Bundles and tabs that were not migrated to Conductor were archived here when the non-Conductor module system was removed
(source-academy/modules#1001). To bring one back, port it to a Conductor plugin (see `src/bundles/rune` or `src/bundles/repeat`) and move it
back to `src/bundles` (and its tab to `src/tabs`).

The legacy development server is retained in `devserver/` for reference. It depends on the old module system and is excluded from
Yarn workspaces, active tests, and CI. Use the Source Academy frontend for current module development.
