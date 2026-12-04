import { DataType, type TypedValue } from '@sourceacademy/conductor/types';
import { TestDataHandler, numberValue, stringValue } from '@sourceacademy/modules-testplugin';
import { describe, expect, test } from 'vitest';
import { NO_EVALUATOR_SPACER, NO_EVALUATOR_WARNING } from '../protocol';
import { checkColorStringValidity, decodeHtmlEntities, processRichDisplayContent, segmentsToLegacyHtml, xssStringCheck } from '../rich_display';

async function pairOf(
  evaluator: TestDataHandler,
  head: TypedValue<DataType>,
  tail: TypedValue<DataType>
): Promise<TypedValue<DataType.PAIR>> {
  return evaluator.pair_make(head, tail);
}

describe(xssStringCheck, () => {
  test('reports a string with no forbidden substring as safe', () => {
    expect(xssStringCheck('Hello World')).toBe('safe');
  });

  test.each([
    ['<b>bold</b>', '<'],
    ['a\\b', '\\'],
    ['SCRIPT tag', 'script'],
    // 'javascript' itself contains 'script' as a substring, and 'script' is checked first in the
    // forbidden-word list, so the reported word is 'script', not 'javascript'.
    ['javascript:alert(1)', 'script'],
    ['eval(x)', 'eval'],
    ['document.write', 'document'],
    ['window.location', 'window'],
    ['console.log', 'console'],
    ['location.href', 'location']
  ])('flags %s as unsafe (%s)', (input, expected) => {
    expect(xssStringCheck(input)).toBe(expected);
  });
});

describe(checkColorStringValidity, () => {
  test('accepts a well-formed 6-digit hex colour', () => {
    expect(checkColorStringValidity('#ff9700')).toBe(true);
  });

  test('accepts uppercase hex digits (case-folded before matching)', () => {
    expect(checkColorStringValidity('#FF9700')).toBe(true);
  });

  test('rejects a string with no hex colour at all', () => {
    expect(checkColorStringValidity('not-a-colour')).toBe(false);
  });

  test('rejects a colour missing digits', () => {
    expect(checkColorStringValidity('#fff')).toBe(false);
  });

  test('rejects trailing characters after the six hex digits', () => {
    // Regression test: an unanchored regex would accept this (it *contains* a valid 6-digit hex
    // sequence) even though the whole string isn't just a colour - see the processRichDisplayContent
    // test below for why that mattered (attribute break-out via a crafted clrt/clrb tail).
    expect(checkColorStringValidity('#ff0000" onmouseover="alert(1)')).toBe(false);
  });
});

describe(processRichDisplayContent, () => {
  test('a safe string becomes an unstyled text span', async () => {
    const evaluator = new TestDataHandler();
    const result = await processRichDisplayContent(evaluator, stringValue('Hello World'), 'rich_repl_display');
    expect(result).toEqual({ kind: 'text', text: 'Hello World' });
  });

  test('empty text, newlines, quotes and ampersands are kept as-is', async () => {
    const evaluator = new TestDataHandler();
    const text = 'line 1\nline 2 "quoted" \'single\' & more';
    const value = await pairOf(evaluator, stringValue(text), stringValue('bold'));
    expect(await processRichDisplayContent(evaluator, value, 'rich_repl_display'))
      .toEqual({ kind: 'text', text, bold: true });
    expect(await processRichDisplayContent(evaluator, stringValue(''), 'rich_repl_display'))
      .toEqual({ kind: 'text', text: '' });
  });

  test('markup characters in the text are still rejected', async () => {
    const evaluator = new TestDataHandler();
    await expect(processRichDisplayContent(evaluator, stringValue('<img src=x onerror=alert(1)>'), 'rich_repl_display'))
      .rejects.toThrow(/</);
  });

  test('an unsafe string throws, naming the forbidden word', async () => {
    const evaluator = new TestDataHandler();
    await expect(processRichDisplayContent(evaluator, stringValue('run eval(x) now'), 'rich_repl_display'))
      .rejects.toThrow(/eval/);
  });

  test('a value that is neither a string nor a pair is rejected', async () => {
    const evaluator = new TestDataHandler();
    await expect(processRichDisplayContent(evaluator, numberValue(5), 'rich_repl_display'))
      .rejects.toThrow(/pair or string/);
  });

  test.each([
    ['bold', { bold: true }],
    ['italic', { italic: true }],
    ['underline', { underline: true }],
    ['small', { fontSizePx: 14 }],
    ['medium', { fontSizePx: 20 }],
    ['large', { fontSizePx: 25 }],
    ['gigantic', { fontSizePx: 50 }]
  ])('the named style %s sets its field on the span', async (style, expected) => {
    const evaluator = new TestDataHandler();
    const value = await pairOf(evaluator, stringValue('Hello'), stringValue(style));
    const result = await processRichDisplayContent(evaluator, value, 'rich_repl_display');
    expect(result).toEqual({ kind: 'text', text: 'Hello', ...expected });
  });

  test('a style name inherited from Object.prototype is not a style', async () => {
    const evaluator = new TestDataHandler();
    const value = await pairOf(evaluator, stringValue('Hello'), stringValue('toString'));
    await expect(processRichDisplayContent(evaluator, value, 'rich_repl_display')).rejects.toThrow(/toString/);
  });

  test('an unknown named style throws', async () => {
    const evaluator = new TestDataHandler();
    const value = await pairOf(evaluator, stringValue('Hello'), stringValue('not-a-style'));
    await expect(processRichDisplayContent(evaluator, value, 'rich_repl_display')).rejects.toThrow(/not-a-style/);
  });

  test('a pair tail that is not a string throws', async () => {
    const evaluator = new TestDataHandler();
    const value = await pairOf(evaluator, stringValue('Hello'), numberValue(5));
    await expect(processRichDisplayContent(evaluator, value, 'rich_repl_display')).rejects.toThrow(/should always be a string/);
  });

  test('a clrt pair sets the text colour', async () => {
    const evaluator = new TestDataHandler();
    const value = await pairOf(evaluator, stringValue('Hello'), stringValue('clrt#ff0000'));
    const result = await processRichDisplayContent(evaluator, value, 'rich_repl_display');
    expect(result).toEqual({ kind: 'text', text: 'Hello', color: '#ff0000' });
  });

  test('a clrb pair sets the background colour', async () => {
    const evaluator = new TestDataHandler();
    const value = await pairOf(evaluator, stringValue('Hello'), stringValue('clrb#00ff00'));
    const result = await processRichDisplayContent(evaluator, value, 'rich_repl_display');
    expect(result).toEqual({ kind: 'text', text: 'Hello', backgroundColor: '#00ff00' });
  });

  test('an unknown colour type (neither t nor b) throws', async () => {
    const evaluator = new TestDataHandler();
    const value = await pairOf(evaluator, stringValue('Hello'), stringValue('clrx#ff0000'));
    await expect(processRichDisplayContent(evaluator, value, 'rich_repl_display')).rejects.toThrow(/Unknown colour type/);
  });

  test('an invalid hex colour throws', async () => {
    const evaluator = new TestDataHandler();
    const value = await pairOf(evaluator, stringValue('Hello'), stringValue('clrt#zzzzzz'));
    await expect(processRichDisplayContent(evaluator, value, 'rich_repl_display')).rejects.toThrow(/Invalid html colour/);
  });

  test('a colour tail crafted to break out of the style attribute is rejected, not passed through', async () => {
    // Regression test for the unanchored-regex XSS: this contains a valid #ff0000, but also a
    // quote that would close the style="..." attribute the tab renders this into and inject an
    // arbitrary attribute/event handler. Must be rejected outright, not merely have the extra
    // characters silently accepted as part of the "colour".
    const evaluator = new TestDataHandler();
    const value = await pairOf(evaluator, stringValue('Hello'), stringValue('clrt#ff0000" onmouseover="alert(1)'));
    await expect(processRichDisplayContent(evaluator, value, 'rich_repl_display')).rejects.toThrow(/Invalid html colour/);
  });

  test('a cyclic pair (via set_head/set_tail) is rejected instead of recursing forever', async () => {
    const evaluator = new TestDataHandler();
    // A two-cycle where every node has a valid style tail, so the CONST_STRING base case is never
    // reached on its own - only a depth bound stops this.
    const a = await pairOf(evaluator, numberValue(0), stringValue('bold'));
    const b = await pairOf(evaluator, a, stringValue('italic'));
    await evaluator.pair_sethead(a, b);

    await expect(processRichDisplayContent(evaluator, a, 'rich_repl_display')).rejects.toThrow(/too deep|cyclic/);
  });

  test('nested style pairs combine on one span', async () => {
    const evaluator = new TestDataHandler();
    let value: TypedValue<DataType> = stringValue('Hello World');
    for (const style of ['underline', 'italic', 'bold', 'gigantic', 'clrb#A000A0', 'clrt#ff9700']) {
      value = await pairOf(evaluator, value, stringValue(style));
    }

    const result = await processRichDisplayContent(evaluator, value, 'rich_repl_display');
    expect(result).toEqual({
      kind: 'text',
      text: 'Hello World',
      underline: true,
      italic: true,
      bold: true,
      fontSizePx: 50,
      backgroundColor: '#A000A0',
      color: '#ff9700'
    });
  });

  test('when styles conflict, the innermost one wins (as the later CSS declaration did)', async () => {
    const evaluator = new TestDataHandler();
    let value: TypedValue<DataType> = stringValue('x');
    for (const style of ['small', 'clrt#111111', 'clrb#222222', 'gigantic', 'clrt#333333', 'clrb#444444']) {
      value = await pairOf(evaluator, value, stringValue(style));
    }

    const result = await processRichDisplayContent(evaluator, value, 'rich_repl_display');
    expect(result).toEqual({ kind: 'text', text: 'x', fontSizePx: 14, color: '#111111', backgroundColor: '#222222' });
  });
});

describe(decodeHtmlEntities, () => {
  test('decodes the references rich text could use when it was rendered as HTML', () => {
    expect(decodeHtmlEntities('a &lt; b &gt; c &amp; &quot;d&quot; &apos;e&apos;')).toBe('a < b > c & "d" \'e\'');
    expect(decodeHtmlEntities('x&nbsp;y')).toBe('x y');
    expect(decodeHtmlEntities('&#60;&#x3E;&#X41;')).toBe('<>A');
  });

  test('leaves unknown names, invalid code points and bare ampersands as typed', () => {
    expect(decodeHtmlEntities('&bogus; &#0; &#xD800; &#1114112; & ;')).toBe('&bogus; &#0; &#xD800; &#1114112; & ;');
  });

  test('a decoded "<" stays text: the span carries it, nothing is parsed', async () => {
    const evaluator = new TestDataHandler();
    const value = await pairOf(evaluator, stringValue('1 &lt; 2'), stringValue('bold'));
    expect(await processRichDisplayContent(evaluator, value, 'rich_repl_display'))
      .toEqual({ kind: 'text', text: '1 < 2', bold: true });
  });
});

describe(segmentsToLegacyHtml, () => {
  test('produces the markup older Repl tabs render', () => {
    expect(segmentsToLegacyHtml([{ kind: 'text', text: 'hi', bold: true, fontSizePx: 25, color: '#ff0000' }]))
      .toBe('<span style="font-weight:bold;font-size: 25px;color:#ff0000;">hi</span>');
    expect(segmentsToLegacyHtml(NO_EVALUATOR_SPACER)).toBe('<br>');
    expect(segmentsToLegacyHtml(NO_EVALUATOR_WARNING)).toBe(
      'If you see this, please check whether you have called <span style="font-weight:bold;font-style:italic;">set_evaluator</span> function with the correct parameter before using the Programmable Repl Tab.'
    );
  });

  test('escapes every text, including characters decoded from references', () => {
    expect(segmentsToLegacyHtml([{ kind: 'text', text: '1 < 2 & "x" \'y\' <img src=x onerror=alert(1)>', italic: true }]))
      .toBe('<span style="font-style:italic;">1 &lt; 2 &amp; &quot;x&quot; &#39;y&#39; &lt;img src=x onerror=alert(1)&gt;</span>');
  });
});
