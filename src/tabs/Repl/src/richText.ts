/**
 * Validation for `richtext` REPL output before it is inserted as HTML.
 *
 * The repl bundle runs in the evaluator worker alongside the student's program and builds each
 * rich-text entry from `rich_repl_display` as a single `<span style="...">text</span>`; it also
 * sends two fixed messages of its own (see protocol.ts). This tab renders that string with
 * `dangerouslySetInnerHTML` on the main page, so it must not rely on checks made inside the
 * worker. An entry is rendered as HTML only when it has exactly the shape the bundle produces,
 * using only the styles the bundle can emit; anything else is shown as plain text.
 * @module repl
 */

import { NO_EVALUATOR_SPACER, NO_EVALUATOR_WARNING } from '@sourceacademy/bundle-repl/protocol';

// Fixed messages the bundle itself sends (not built from student input); allowed by exact match.
const FIXED_BUNDLE_ENTRIES: ReadonlySet<string> = new Set([NO_EVALUATOR_SPACER, NO_EVALUATOR_WARNING]);

// One declaration per style the bundle can produce (see bundle-repl's rich_display.ts).
const ALLOWED_DECLARATION = String.raw`(?:font-weight:bold|font-style:italic|font-size: (?:14|20|25|50)px|text-decoration: underline|(?:background-)?color:#[0-9a-fA-F]{6});`;

// `<span style="DECLARATIONS">TEXT</span>`, where TEXT cannot contain markup characters.
const RICH_TEXT_SHAPE = new RegExp(String.raw`^<span style="(?:${ALLOWED_DECLARATION})*">[^<>\\]*</span>$`, 'u');

/**
 * Returns whether `html` is a rich-text entry in the exact form the repl bundle emits, and so is
 * safe to insert as HTML.
 */
export function isAllowedRichText(html: string): boolean {
  return FIXED_BUNDLE_ENTRIES.has(html) || RICH_TEXT_SHAPE.test(html);
}
