/**
 * The `matrix` module provides a 16-by-16 grid in the Matrix tab for composing note patterns.
 * Click a cell to turn it on or off.
 *
 * ### Read or clear the pattern
 *
 * {@link !get_matrix} returns a list of 16 rows. Each row is a list of 16 boolean values:
 * `true` means the cell is on and `false` means it is off.
 * Rows are numbered from 0 at the bottom; columns are numbered from 0 at the left.
 *
 * ```js
 * import { get_matrix, clear_matrix } from 'matrix';
 *
 * const pattern = get_matrix();
 * const bottom_left_is_on = list_ref(list_ref(pattern, 0), 0);
 * display(bottom_left_is_on);
 * clear_matrix();
 * ```
 *
 * Use list operations such as `list_ref` to read the result.
 * Call `get_matrix()` again when you need the current pattern after further clicks.
 * {@link !clear_matrix} turns every cell off.
 *
 * ### Play a pattern
 *
 * Clicking cells does not play sound, and this module does not schedule playback.
 * Read successive columns and use functions from the `sound` module to play the selected notes.
 * Use your language's timing functions, such as `set_timeout` in Python, to control when notes play.
 * The grid is kept between runs so you can edit a pattern without rebuilding it in code.
 *
 * @module matrix
 * @author Samyukta Sounderraman
 */
import { makeRpc, type IChannel, type IConduit } from '@sourceacademy/conductor/conduit';
import { BaseModulePlugin, moduleMethod } from '@sourceacademy/conductor/module';
import type { IInterfacableEvaluator } from '@sourceacademy/conductor/runner';
import { DataType, type TypedValue } from '@sourceacademy/conductor/types';

import { matrixToConductorList } from './functions';
import { MATRIX_CHANNEL_ID, MATRIX_TAB_NAME, type MatrixTabRpc } from './protocol';

type MatrixTabLoader = {
  tabs: string[];
  loadTab: (tab: string) => void;
};

export default class MatrixModulePlugin extends BaseModulePlugin {
  id = 'matrix';
  override exportedNames = ['get_matrix', 'clear_matrix'] as const;
  static override channelAttach = [MATRIX_CHANNEL_ID];

  private readonly __io: MatrixTabRpc;
  private readonly __tabLoader: MatrixTabLoader | undefined;
  private __tabLoaded = false;

  constructor(
    conduit: IConduit,
    [channel]: IChannel<any>[],
    evaluator: IInterfacableEvaluator,
    tabLoader?: MatrixTabLoader
  ) {
    if (!channel) {
      // Conductor registration guarantees that this channel is provided.
      throw new Error('Matrix channel is required but was not provided.');
    }
    super(conduit, [channel], evaluator);
    this.__tabLoader = tabLoader;
    // The tab is the web plugin holding the actual grid state and canvas: it does the actual DOM
    // work (only available on the browser main thread, not inside this runner's Worker) and
    // replies over the same channel via Conductor's RPC helper.
    this.__io = makeRpc<Record<string, never>, MatrixTabRpc>(channel, {});
  }

  /**
   * Loads the host-side tab, lazily - only the first time a host-bridged function (get_matrix/
   * clear_matrix) is actually called, matching `sound`'s pattern. Without this, nothing ever tells
   * the host to construct the Matrix tab plugin, and __io's RPC calls hang forever waiting
   * for a reply from a tab that was never loaded.
   */
  private __ensureTabLoaded(): void {
    if (this.__tabLoaded || this.__tabLoader === undefined) return;
    if (!this.__tabLoader.tabs.includes(MATRIX_TAB_NAME)) return;

    this.__tabLoader.loadTab(MATRIX_TAB_NAME);
    this.__tabLoaded = true;
  }

  /**
   * Returns the current values of the tone matrix as a list of lists of boolean values, such
   * that `list_ref(list_ref(get_matrix(), my_row), my_column)` evaluates to `true` if the matrix
   * currently is ticked in row `my_row` and column `my_column`, and `false` otherwise. Rows are
   * counted starting with 0 from the bottom of the matrix, and columns starting with 0 from the
   * left.
   * @returns a list of 16 lists of 16 booleans
   * @function
   */
  @moduleMethod([], DataType.LIST)
  async* get_matrix(): AsyncGenerator<void, TypedValue<DataType.LIST>, undefined> {
    this.__ensureTabLoaded();
    const matrix = await this.__io.getMatrix();
    return matrixToConductorList(this.evaluator, matrix);
  }

  /**
   * Resets the tone matrix, clearing every ticked square.
   * @function
   */
  @moduleMethod([], DataType.VOID)
  async* clear_matrix(): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    await this.__io.clearMatrix();
    return { type: DataType.VOID, value: undefined };
  }
}
