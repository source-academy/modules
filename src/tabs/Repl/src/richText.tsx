/**
 * Rendering for `richtext` REPL output.
 *
 * The repl bundle runs in the evaluator worker alongside the student's program and sends each
 * rich-text entry as a list of {@link RichTextSegment}s (see the bundle's protocol.ts). This tab
 * runs on the main page, so it does not trust that data: every segment is re-validated here,
 * styles are built as a React style object from a fixed set of properties, and text is only ever
 * rendered as a text node. No HTML from the worker is parsed.
 * @module repl
 */
import type { ReplOutputEntry, RichTextFontSizePx, RichTextSegment, RichTextSpan } from '@sourceacademy/bundle-repl/protocol';
import type { CSSProperties, ReactElement, ReactNode } from 'react';

const FONT_SIZES: ReadonlySet<unknown> = new Set<RichTextFontSizePx>([14, 20, 25, 50]);
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/u;

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value);
}

/**
 * Validates one segment received from the bundle. Returns a fresh segment holding only the
 * recognised fields with valid values (unknown sizes and malformed colours are dropped), or
 * `null` if it is not a segment at all.
 */
export function sanitizeSegment(raw: unknown): RichTextSegment | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const segment = raw as Record<string, unknown>;

  if (segment.kind === 'break') return { kind: 'break' };
  if (segment.kind !== 'text' || typeof segment.text !== 'string') return null;

  const span: RichTextSpan = { kind: 'text', text: segment.text };
  if (segment.bold === true) span.bold = true;
  if (segment.italic === true) span.italic = true;
  if (segment.underline === true) span.underline = true;
  if (FONT_SIZES.has(segment.fontSizePx)) span.fontSizePx = segment.fontSizePx as RichTextFontSizePx;
  if (isHexColor(segment.color)) span.color = segment.color;
  if (isHexColor(segment.backgroundColor)) span.backgroundColor = segment.backgroundColor;
  return span;
}

/** Validates a `richtext` entry's segment list; anything that is not a valid segment is dropped. */
export function sanitizeSegments(raw: unknown): RichTextSegment[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(sanitizeSegment).filter((segment): segment is RichTextSegment => segment !== null);
}

/** The inline style for an already-sanitized text span. */
export function spanStyle(span: RichTextSpan): CSSProperties {
  const style: CSSProperties = {};
  if (span.bold) style.fontWeight = 'bold';
  if (span.italic) style.fontStyle = 'italic';
  if (span.fontSizePx !== undefined) style.fontSize = `${span.fontSizePx}px`;
  if (span.underline) style.textDecoration = 'underline';
  if (span.color !== undefined) style.color = span.color;
  if (span.backgroundColor !== undefined) style.backgroundColor = span.backgroundColor;
  return style;
}

/** Renders a `richtext` entry's (unvalidated) segments as React elements. */
export function renderRichText(rawSegments: unknown): ReactNode[] {
  // Segments are never reordered within an entry, so the index is a stable key.
  return sanitizeSegments(rawSegments).map((segment, index) => segment.kind === 'break'
    ? <br key={index} />
    : <span key={index} style={spanStyle(segment)}>{segment.text}</span>);
}

/**
 * Renders one output entry received from the bundle. Rich text is built from validated segments
 * and never inserted as HTML. An older cached bundle may still send rich text as an HTML string
 * in `content`; that is shown as plain text rather than dropped.
 */
export function renderOutputEntry(entry: ReplOutputEntry, key: number, baseStyle: CSSProperties): ReactElement {
  const style = typeof entry.color === 'string' && entry.color !== '' ? { ...baseStyle, color: entry.color } : baseStyle;
  if (entry.outputMethod === 'richtext') {
    const legacy = (entry as { content?: unknown }).content;
    const body = !Array.isArray(entry.segments) && typeof legacy === 'string'
      ? legacy
      : renderRichText(entry.segments);
    return <div key={key} style={style}>{body}</div>;
  }
  return <div key={key} style={style}>{String(entry.content)}</div>;
}
