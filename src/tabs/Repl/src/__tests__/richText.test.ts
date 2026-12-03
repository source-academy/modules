import { NO_EVALUATOR_SPACER, NO_EVALUATOR_WARNING } from '@sourceacademy/bundle-repl/protocol';
import { describe, expect, test } from 'vitest';
import { isAllowedRichText } from '../richText';

// Styles exactly as bundle-repl's rich_display.ts emits them.
const STYLES = [
  'font-weight:bold;',
  'font-style:italic;',
  'font-size: 14px;',
  'font-size: 20px;',
  'font-size: 25px;',
  'font-size: 50px;',
  'text-decoration: underline;',
  'color:#ff0000;',
  'background-color:#00AA11;'
];

const span = (style: string, text: string) => `<span style="${style}">${text}</span>`;

describe('isAllowedRichText', () => {
  test('accepts every style the bundle can produce, alone and combined', () => {
    for (const style of STYLES) {
      expect(isAllowedRichText(span(style, 'hello'))).toBe(true);
    }
    expect(isAllowedRichText(span(STYLES.join(''), 'all styles at once'))).toBe(true);
    expect(isAllowedRichText(span('', 'no style'))).toBe(true);
    expect(isAllowedRichText(span('font-weight:bold;', ''))).toBe(true);
    expect(isAllowedRichText(span('color:#123abc;', 'quotes " and & are fine as text'))).toBe(true);
  });

  test('accepts the fixed messages the bundle sends when no evaluator is set', () => {
    expect(isAllowedRichText(NO_EVALUATOR_SPACER)).toBe(true);
    expect(isAllowedRichText(NO_EVALUATOR_WARNING)).toBe(true);
  });

  test('accepts only those fixed messages exactly, not variations of them', () => {
    expect(isAllowedRichText(`${NO_EVALUATOR_SPACER}<img src=x onerror=alert(1)>`)).toBe(false);
    expect(isAllowedRichText(`${NO_EVALUATOR_WARNING} `)).toBe(false);
    expect(isAllowedRichText('<br/>')).toBe(false);
  });

  test('rejects markup in the text', () => {
    expect(isAllowedRichText(span('font-weight:bold;', '<img src=x onerror=alert(1)>'))).toBe(false);
    expect(isAllowedRichText(span('', '</span><script>alert(1)</script>'))).toBe(false);
  });

  test('rejects styles or attributes the bundle never emits', () => {
    expect(isAllowedRichText(span('background:url(https://example.com/x);', 'x'))).toBe(false);
    expect(isAllowedRichText(span('color:red;', 'x'))).toBe(false);
    expect(isAllowedRichText('<span style="" onmouseover="alert(1)">x</span>')).toBe(false);
    expect(isAllowedRichText('<span style="font-weight:bold;" id="x">x</span>')).toBe(false);
  });

  test('rejects other elements and trailing content', () => {
    expect(isAllowedRichText('<div style="">x</div>')).toBe(false);
    expect(isAllowedRichText(`${span('', 'x')}<img src=x onerror=alert(1)>`)).toBe(false);
    expect(isAllowedRichText(`<b>${span('', 'x')}</b>`)).toBe(false);
  });
});
