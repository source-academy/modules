/**
 * The `scrabble` module supplies word data from this
 * [Scrabble dictionary](https://github.com/benjamincrom/scrabble/blob/master/scrabble/dictionary.json).
 * Use it for word searches and word-game exercises.
 *
 * ### Choose a data set
 *
 * | Export | Contents |
 * | --- | --- |
 * | `scrabble_words` | An array of allowed words, each a string |
 * | `scrabble_letters` | An array containing each word as an array of single-letter strings |
 * | `scrabble_words_tiny` | Every 100th word from the full word array |
 * | `scrabble_letters_tiny` | The matching letter arrays for the tiny word array |
 *
 * These exports are arrays, not Source lists.
 * The word and letter arrays have corresponding entries at the same index.
 * The tiny arrays are convenient when trying a program before using the full dictionary.
 *
 * ### Read words and letters
 *
 * ```js
 * import { scrabble_words_tiny, scrabble_letters_tiny } from 'scrabble';
 *
 * const word = scrabble_words_tiny[0];
 * const letters = scrabble_letters_tiny[0];
 * display(word);
 * display(letters[0]);
 * ```
 *
 * Dictionary words use lowercase letters. Match that spelling when comparing a word with an entry.
 * Use normal array operations to search or process the data.
 * This module supplies the dictionary; it does not check board placement, available tiles or scores.
 *
 * @module scrabble
 * @author Martin Henz
 */
import type { IChannel, IConduit } from '@sourceacademy/conductor/conduit';
import { BaseModulePlugin } from '@sourceacademy/conductor/module';
import type { IInterfacableEvaluator } from '@sourceacademy/conductor/runner';
import { DataType, type IDataHandler, type TypedValue } from '@sourceacademy/conductor/types';

import {
  scrabble_letters,
  scrabble_letters_tiny,
  scrabble_words,
  scrabble_words_tiny
} from './functions';

async function makeStringArray(
  evaluator: IDataHandler,
  words: readonly string[]
): Promise<TypedValue<DataType.ARRAY, DataType.CONST_STRING>> {
  const array = await evaluator.array_make(DataType.CONST_STRING, words.length);
  for (let i = 0; i < words.length; i++) {
    await evaluator.array_set(array, i, { type: DataType.CONST_STRING, value: words[i] });
  }
  return array;
}

async function makeLetterArray(
  evaluator: IDataHandler,
  letterLists: readonly (readonly string[])[]
): Promise<TypedValue<DataType.ARRAY, DataType.ARRAY>> {
  // array_make requires an explicit init value for DataType.ARRAY elements - there's no sensible
  // implicit zero-value for "an array of arrays". Every slot gets overwritten below, so the
  // content doesn't matter; it just needs to be a valid placeholder.
  const placeholder = await evaluator.array_make(DataType.CONST_STRING, 0);
  const outer = await evaluator.array_make(DataType.ARRAY, letterLists.length, placeholder);
  for (let i = 0; i < letterLists.length; i++) {
    await evaluator.array_set(outer, i, await makeStringArray(evaluator, letterLists[i]));
  }
  return outer;
}

export default class ScrabbleModulePlugin extends BaseModulePlugin {
  id = 'scrabble';
  override exportedNames = [] as const;
  static override channelAttach = [];
  constructor(conduit: IConduit, channels: IChannel<any>[], evaluator: IInterfacableEvaluator) {
    super(conduit, channels, evaluator);
  }

  private __initialised = false;

  /**
   * An array of strings, each representing an allowed word in Scrabble.
   *
   * @category Data
   * @publicType string[]
   */
  scrabble_words!: string[];

  /**
   * An array of arrays of strings. Each array of strings represents an
   * allowed word in Scrabble and contains the letters of that word as
   * single-character strings in the order in which the letters appear
   * in the word.
   *
   * @category Data
   * @publicType string[][]
   */
  scrabble_letters!: string[][];

  /**
   * A smaller sample of `scrabble_words`, containing every 100th word.
   *
   * @category Data
   * @publicType string[]
   */
  scrabble_words_tiny!: string[];

  /**
   * A smaller sample of `scrabble_letters`, corresponding to `scrabble_words_tiny`.
   *
   * @category Data
   * @publicType string[][]
   */
  scrabble_letters_tiny!: string[][];

  // Export native indexable arrays, rather than opaque values, so programs can inspect the dictionary.
  // Static data needs explicit initialization because exportedNames/moduleMethod only handles functions.
  override async initialise() {
    // A second call would otherwise rebuild all four Conductor arrays (~246ms
    // of array_set calls for ~173,000 words) and re-push every export onto
    // `exports` again - super.initialise() isn't idempotent either, so the
    // guard has to cover it too.
    if (this.__initialised) return;
    this.__initialised = true;

    await super.initialise();
    this.scrabble_words = scrabble_words;
    this.scrabble_letters = scrabble_letters;
    this.scrabble_words_tiny = scrabble_words_tiny;
    this.scrabble_letters_tiny = scrabble_letters_tiny;

    const [words, letters, wordsTiny, lettersTiny] = await Promise.all([
      makeStringArray(this.evaluator, scrabble_words),
      makeLetterArray(this.evaluator, scrabble_letters),
      makeStringArray(this.evaluator, scrabble_words_tiny),
      makeLetterArray(this.evaluator, scrabble_letters_tiny)
    ]);
    this.exports.push(
      { symbol: 'scrabble_words', value: words },
      { symbol: 'scrabble_letters', value: letters },
      { symbol: 'scrabble_words_tiny', value: wordsTiny },
      { symbol: 'scrabble_letters_tiny', value: lettersTiny }
    );
  }
}
