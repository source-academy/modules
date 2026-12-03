import { NO_EVALUATOR_SPACER, NO_EVALUATOR_WARNING } from '@sourceacademy/bundle-repl/protocol';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { renderOutputEntry, renderRichText, sanitizeSegment, sanitizeSegments } from '../richText';

const markup = (segments: unknown) => renderToStaticMarkup(<div>{renderRichText(segments)}</div>);

describe(sanitizeSegment, () => {
  test('keeps every field the bundle can produce', () => {
    const span = {
      kind: 'text',
      text: 'hi',
      bold: true,
      italic: true,
      underline: true,
      fontSizePx: 25,
      color: '#ff9700',
      backgroundColor: '#A000A0'
    };
    expect(sanitizeSegment(span)).toEqual(span);
    expect(sanitizeSegment({ kind: 'break' })).toEqual({ kind: 'break' });
  });

  test('drops unknown sizes, malformed colours, non-boolean flags and unknown fields', () => {
    expect(sanitizeSegment({
      kind: 'text',
      text: 'x',
      bold: 'yes',
      fontSizePx: 13,
      color: 'red',
      backgroundColor: '#ff0000;background:url(https://example.com/x)',
      style: 'position:fixed',
      onClick: 'alert(1)'
    })).toEqual({ kind: 'text', text: 'x' });
    expect(sanitizeSegment({ kind: 'break', text: '<img src=x onerror=alert(1)>' })).toEqual({ kind: 'break' });
  });

  test('rejects values that are not segments', () => {
    expect(sanitizeSegment(null)).toBeNull();
    expect(sanitizeSegment('<b>x</b>')).toBeNull();
    expect(sanitizeSegment({ kind: 'html', html: '<b>x</b>' })).toBeNull();
    expect(sanitizeSegment({ kind: 'text', text: 5 })).toBeNull();
    expect(sanitizeSegment({ kind: 'text', text: { toString: () => '<b>x</b>' } })).toBeNull();
  });

  test('a segment list that is not an array renders nothing', () => {
    expect(sanitizeSegments('<span style="">x</span>')).toEqual([]);
    expect(sanitizeSegments(undefined)).toEqual([]);
  });
});

describe(renderRichText, () => {
  test.each([
    [{ bold: true }, 'font-weight:bold'],
    [{ italic: true }, 'font-style:italic'],
    [{ underline: true }, 'text-decoration:underline'],
    [{ fontSizePx: 14 }, 'font-size:14px'],
    [{ fontSizePx: 20 }, 'font-size:20px'],
    [{ fontSizePx: 25 }, 'font-size:25px'],
    [{ fontSizePx: 50 }, 'font-size:50px'],
    [{ color: '#ff0000' }, 'color:#ff0000'],
    [{ backgroundColor: '#00AA11' }, 'background-color:#00AA11']
  ])('renders %o as an inline style', (fields, css) => {
    expect(markup([{ kind: 'text', text: 'hello', ...fields }]))
      .toBe(`<div><span style="${css}">hello</span></div>`);
  });

  test('combines styles on one span', () => {
    expect(markup([{
      kind: 'text',
      text: 'Hello World',
      underline: true,
      italic: true,
      bold: true,
      fontSizePx: 50,
      backgroundColor: '#A000A0',
      color: '#ff9700'
    }])).toBe('<div><span style="font-weight:bold;font-style:italic;font-size:50px;text-decoration:underline;color:#ff9700;background-color:#A000A0">Hello World</span></div>');
  });

  test('renders empty, multi-line and punctuation-heavy text literally', () => {
    expect(markup([{ kind: 'text', text: '' }])).toBe('<div><span></span></div>');
    expect(markup([{ kind: 'text', text: 'a\nb "c" & \'d\'' }]))
      .toBe('<div><span>a\nb &quot;c&quot; &amp; &#x27;d&#x27;</span></div>');
  });

  test('markup in the text is shown as text, not parsed', () => {
    const html = markup([{ kind: 'text', text: '<img src=x onerror=alert(1)>', bold: true }]);
    expect(html).toBe('<div><span style="font-weight:bold">&lt;img src=x onerror=alert(1)&gt;</span></div>');
    expect(html).not.toContain('<img');
  });

  test('renders the no-evaluator messages as a blank line and a warning with set_evaluator in bold italics', () => {
    expect(markup(NO_EVALUATOR_SPACER)).toBe('<div><br/></div>');
    expect(markup(NO_EVALUATOR_WARNING)).toBe(
      '<div><span>If you see this, please check whether you have called </span>'
      + '<span style="font-weight:bold;font-style:italic">set_evaluator</span>'
      + '<span> function with the correct parameter before using the Programmable Repl Tab.</span></div>'
    );
  });
});

describe(renderOutputEntry, () => {
  const base = { fontFamily: 'monospace' };
  const entryMarkup = (entry: unknown) => renderToStaticMarkup(renderOutputEntry(entry as any, 0, base));

  test('rich text is rendered as styled spans inside a div carrying the entry colour', () => {
    expect(entryMarkup({
      segments: [{ kind: 'text', text: '<b>hi</b>', bold: true }, { kind: 'break' }],
      color: 'yellow',
      outputMethod: 'richtext'
    })).toBe('<div style="font-family:monospace;color:yellow"><span style="font-weight:bold">&lt;b&gt;hi&lt;/b&gt;</span><br/></div>');
  });

  test('the no-evaluator warning keeps its bold italic set_evaluator', () => {
    expect(entryMarkup({ segments: NO_EVALUATOR_WARNING, color: 'yellow', outputMethod: 'richtext' }))
      .toContain('<span style="font-weight:bold;font-style:italic">set_evaluator</span>');
  });

  test('an older bundle sending rich text as an HTML string is shown as plain text, not dropped', () => {
    expect(entryMarkup({ content: '<span style="font-weight:bold;">hi</span>', color: '', outputMethod: 'richtext' }))
      .toBe('<div style="font-family:monospace">&lt;span style=&quot;font-weight:bold;&quot;&gt;hi&lt;/span&gt;</div>');
  });

  test('plain text is escaped, and non-string content does not crash rendering', () => {
    expect(entryMarkup({ content: '<i>x</i>', color: 'cyan', outputMethod: 'plaintext' }))
      .toBe('<div style="font-family:monospace;color:cyan">&lt;i&gt;x&lt;/i&gt;</div>');
    expect(() => entryMarkup({ content: { not: 'a string' }, color: '', outputMethod: 'plaintext' })).not.toThrow();
  });
});
