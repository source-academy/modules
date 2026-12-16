/**
 * Wire protocol between the repl bundle (running in Conductor's runner Worker) and the Repl tab
 * (running on the browser main thread).
 * @module repl
 */

export const REPL_CHANNEL_ID = 'sourceacademy-repl-channel';
export const REPL_WEB_ID = 'repl-web';
export const REPL_TAB_NAME = 'Repl';

export type ReplOutputMethod = 'plaintext' | 'richtext';

/** Font sizes (in px) for `rich_repl_display`'s `small`/`medium`/`large`/`gigantic` styles. */
export type RichTextFontSizePx = 14 | 20 | 25 | 50;

/** A run of text with the styles `rich_repl_display` applied to it. */
export type RichTextSpan = {
  kind: 'text';
  /** Shown as literal text - never interpreted as markup. */
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontSizePx?: RichTextFontSizePx;
  /** `#rrggbb` */
  color?: string;
  /** `#rrggbb` */
  backgroundColor?: string;
};

/** A line break (previously `<br>`). */
export type RichTextLineBreak = {
  kind: 'break';
};

export type RichTextSegment = RichTextSpan | RichTextLineBreak;

/**
 * Plain text output (repl_display, evaluator results and errors). `content` is shown as text.
 */
export type ReplPlainTextEntry = {
  outputMethod: 'plaintext';
  content: string;
  color: string;
};

/**
 * Styled output (rich_repl_display and the bundle's own messages). Sent as structured data
 * rather than HTML: the tab builds the elements and styles itself and shows every `text` as
 * literal text, so nothing produced inside the evaluator worker is ever parsed as HTML on the
 * main page. `color` is the default text colour for the whole entry ('' for the tab's default).
 */
export type ReplRichTextEntry = {
  outputMethod: 'richtext';
  segments: RichTextSegment[];
  color: string;
  /**
   * The same output as HTML with every text escaped, for a Repl tab from before `segments`
   * existed (e.g. a cached tab asset loaded next to a newer bundle), which renders `content`.
   * Current tabs render `segments` and ignore this field. Filled in by the bundle when sent.
   */
  content?: string;
};

export type ReplOutputEntry = ReplPlainTextEntry | ReplRichTextEntry;

/**
 * Fixed rich-text entries the bundle sends when Run is pressed before `set_evaluator` was called:
 * a blank line, then a warning naming `set_evaluator` in bold italics.
 */
export const NO_EVALUATOR_SPACER: readonly RichTextSegment[] = [{ kind: 'break' }];
export const NO_EVALUATOR_WARNING: readonly RichTextSegment[] = [
  { kind: 'text', text: 'If you see this, please check whether you have called ' },
  { kind: 'text', text: 'set_evaluator', bold: true, italic: true },
  { kind: 'text', text: ' function with the correct parameter before using the Programmable Repl Tab.' }
];

/** Bundle -> tab: append this entry to the REPL's output history. */
export type ReplOutputMessage = {
  type: 'output';
  entry: ReplOutputEntry;
};

/**
 * Bundle -> tab: the editor's current appearance settings. Replaces whatever the tab is showing,
 * rather than accumulating - unlike output history, there's only ever one "current" value.
 */
export type ReplEditorPropsMessage = {
  type: 'editor_props';
  backgroundImageUrl: string | null;
  backgroundColorAlpha: number;
  fontSize: number;
};

/** Bundle -> tab: overwrite the editor's program text. Also replaces, not accumulates. */
export type ReplSetProgramTextMessage = {
  type: 'set_program_text';
  text: string;
};

/** Bundle -> tab: bring this tab to the front - sent once `set_evaluator` registers successfully,
 * so a program that just finished wiring up the Repl (per the module's documented usage: setup in
 * the main pane, then `set_evaluator` as its last step) lands the student on the Repl tab next,
  rather than leaving them on the editor they just ran. */
export type ReplFocusMessage = {
  type: 'focus';
};

export type ReplDisplayMessage = ReplOutputMessage | ReplEditorPropsMessage | ReplSetProgramTextMessage | ReplFocusMessage;

/** Tab -> bundle: run this code through whatever evaluator was registered via set_evaluator. */
export type ReplRunMessage = {
  type: 'run';
  code: string;
};

/**
 * Tab -> bundle: the tab has (re)connected and is asking for a replay of its backlog - the
 * output history so far, plus the latest editor_props/set_program_text, if any. Without this a
 * program that ran before the tab existed (or a tab being recreated after unmount) would show
 * nothing until the next interaction.
 */
export type ReplRequestMessage = {
  type: 'request';
};

export type ReplChannelMessage = ReplDisplayMessage | ReplRunMessage | ReplRequestMessage;
