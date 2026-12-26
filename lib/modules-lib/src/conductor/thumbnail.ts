/**
 * Shared symbol for a zero-argument thumbnail hook on values passed to `opaque_make`.
 * The hook must never throw: return a data URL, or resolve to one, and return `undefined` on failure.
 * Omit the hook when rendering is unavailable; consumers then display a placeholder.
 * The global symbol name is the contract shared by modules and consumers across packages.
 */
export const RENDER_THUMBNAIL_SYMBOL = Symbol.for('source-academy.stepper.renderThumbnail');
