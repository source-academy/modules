/**
 * Rich-text formatting for `rich_repl_display`. Ported from the pre-Conductor
 * `processRichDisplayContent` (previously in programmable_repl.ts). Pair traversal goes through
 * IDataHandler's `pair_head`/`pair_tail` instead of js-slang's `is_pair`/`head`/`tail`, since
 * js-slang imports resolve to `undefined` at runtime for a Conductor bundle (see index.ts's module
 * doc comment). The result is a structured {@link RichTextSpan}, not HTML: the Repl tab builds the
 * styled element itself and shows the text as literal text.
 * @module repl
 */
import { EvaluatorParameterTypeError, EvaluatorRuntimeError } from '@sourceacademy/conductor/common';
import { DataType, type IDataHandler, type TypedValue } from '@sourceacademy/conductor/types';
import type { RichTextFontSizePx, RichTextSegment, RichTextSpan } from './protocol';

type NamedStyle = { flag: 'bold' | 'italic' | 'underline' } | { fontSizePx: RichTextFontSizePx };

// A Map rather than an object literal, so names like "toString" aren't found on the prototype.
const namedStyles: ReadonlyMap<string, NamedStyle> = new Map<string, NamedStyle>([
  ['bold', { flag: 'bold' }],
  ['italic', { flag: 'italic' }],
  ['small', { fontSizePx: 14 }],
  ['medium', { fontSizePx: 20 }],
  ['large', { fontSizePx: 25 }],
  ['gigantic', { fontSizePx: 50 }],
  ['underline', { flag: 'underline' }]
]);

/**
 * Returns the forbidden word present in the string "str" if it contains at least one unsafe word.
 * Returns "safe" otherwise. The tab no longer renders rich text as HTML, so this is not what keeps
 * it safe; it is kept so `rich_repl_display` accepts exactly the same strings as before.
 */
export function xssStringCheck(str: string): string {
  const tmp = str.toLowerCase();
  const forbiddenWords = ['\\', '<', '>', 'script', 'javascript', 'eval', 'document', 'window', 'console', 'location'];
  for (const word of forbiddenWords) {
    if (tmp.indexOf(word) !== -1) {
      return word;
    }
  }
  return 'safe';
}

/**
 * Checks if the given string is a valid hex color identifier
 */
export function checkColorStringValidity(htmlColor: string): boolean {
  return /^#[0-9a-f]{6}$/u.test(htmlColor.toLowerCase());
}

const NAMED_ENTITIES: ReadonlyMap<string, string> = new Map([
  ['lt', '<'],
  ['gt', '>'],
  ['amp', '&'],
  ['quot', '"'],
  ['apos', "'"],
  ['nbsp', ' ']
]);

/**
 * Rich text used to be inserted as HTML, so character references in it were decoded: `&lt;` was
 * the only way to show `<` (which is not allowed in rich text) and `&nbsp;` gave fixed spacing.
 * The tab now shows text literally, so the common references are decoded here to keep that
 * output the same. Numeric references and the names above are decoded; anything else is left as
 * typed. The result is only ever shown as text, never parsed as HTML.
 */
export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[a-zA-Z]+);/gu, (reference, body: string) => {
    if (body[0] !== '#') return NAMED_ENTITIES.get(body) ?? reference;
    const codePoint = body[1] === 'x' || body[1] === 'X'
      ? parseInt(body.slice(2), 16)
      : parseInt(body.slice(1), 10);
    return codePoint > 0 && codePoint <= 0x10ffff && !(codePoint >= 0xd800 && codePoint <= 0xdfff)
      ? String.fromCodePoint(codePoint)
      : reference;
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;')
    .replace(/'/gu, '&#39;');
}

/**
 * HTML for a Repl tab from before structured segments (see `ReplRichTextEntry.content`). Uses the
 * same markup the bundle used to send, but every text is escaped, so a tab that inserts it as HTML
 * shows the text literally.
 */
export function segmentsToLegacyHtml(segments: readonly RichTextSegment[]): string {
  return segments.map(segment => {
    if (segment.kind === 'break') return '<br>';
    let style = '';
    if (segment.bold) style += 'font-weight:bold;';
    if (segment.italic) style += 'font-style:italic;';
    if (segment.fontSizePx !== undefined) style += `font-size: ${segment.fontSizePx}px;`;
    if (segment.underline) style += 'text-decoration: underline;';
    if (segment.color !== undefined) style += `color:${segment.color};`;
    if (segment.backgroundColor !== undefined) style += `background-color:${segment.backgroundColor};`;
    const text = escapeHtml(segment.text);
    return style === '' ? text : `<span style="${style}">${text}</span>`;
  }).join('');
}

/** Bounds recursion on a self-referential/cyclic pair built via set_head/set_tail. */
const MAX_STYLE_DEPTH = 64;

/**
 * Recursively turns a `pair(pair(pair("text", style1), style2), style3)`-shaped Source value into
 * a {@link RichTextSpan}. `value` is either a CONST_STRING (the base text) or a PAIR whose tail
 * names a style/colour and whose head is itself processed the same way. When two styles conflict
 * (e.g. two sizes or two text colours), the innermost one wins, as it did when these were emitted
 * as consecutive CSS declarations.
 */
export async function processRichDisplayContent(
  evaluator: IDataHandler,
  value: TypedValue<DataType>,
  func_name: string,
  depth = 0
): Promise<RichTextSpan> {
  if (depth > MAX_STYLE_DEPTH) {
    throw new EvaluatorRuntimeError(`${func_name}: rich text nesting is too deep, or the value is cyclic.`);
  }

  if (value.type === DataType.CONST_STRING) {
    const safeCheckResult = xssStringCheck(value.value);
    if (safeCheckResult !== 'safe') {
      throw new EvaluatorRuntimeError(`${func_name}: For safety, the character/word ${safeCheckResult} is not allowed in rich text output. Please remove it or use plain text output mode and try again.`);
    }
    return { kind: 'text', text: decodeHtmlEntities(value.value) };
  }

  if (value.type !== DataType.PAIR) {
    throw new EvaluatorParameterTypeError(func_name, undefined, 'pair or string', DataType[value.type]);
  }

  const pair = value as TypedValue<DataType.PAIR>;
  const head = await evaluator.pair_head(pair);
  const tail = await evaluator.pair_tail(pair);

  if (tail.type !== DataType.CONST_STRING) {
    throw new EvaluatorRuntimeError(`${func_name}: The tail in style pair should always be a string, but got ${DataType[tail.type]}.`);
  }
  const config_str = tail.value;

  // Validate this level's style before descending, so errors are reported outermost-first as before.
  let apply: (span: RichTextSpan) => void;
  if (config_str.substring(0, 3) === 'clr') {
    let property: 'color' | 'backgroundColor';
    switch (config_str[3]) {
      case 't': {
        property = 'color';
        break;
      }
      case 'b': {
        property = 'backgroundColor';
        break;
      }
      default:
        throw new EvaluatorRuntimeError(`${func_name}: Unknown colour type "${config_str.substring(0, 4)}".`);
    }

    const colorHex = config_str.substring(4);

    if (!checkColorStringValidity(colorHex)) {
      throw new EvaluatorRuntimeError(`${func_name}: Invalid html colour string "${colorHex}". It should start with # and followed by 6 characters representing a hex number.`);
    }

    apply = span => {
      span[property] ??= colorHex;
    };
  } else {
    const namedStyle = namedStyles.get(config_str);
    if (namedStyle === undefined) {
      throw new EvaluatorRuntimeError(`${func_name}: Found undefined style "${config_str}" while processing rich text.`);
    }
    apply = 'flag' in namedStyle
      ? span => {
        span[namedStyle.flag] = true;
      }
      : span => {
        span.fontSizePx ??= namedStyle.fontSizePx;
      };
  }

  const span = await processRichDisplayContent(evaluator, head, func_name, depth + 1);
  apply(span);
  return span;
}
