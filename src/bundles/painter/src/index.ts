/**
 * The module `painter` draws the line-segment painters of SICP section 2.2.4, using the plotly.js
 * library.
 *
 * A *painter* is a function that takes a frame and draws something scaled to fit the frame. The
 * module does not care how frames are represented.
 *
 * ```
 * import { draw_line, display_painter } from "painter";
 * const diagonal = frame => draw_line(pair(0, 0), pair(1, 1));
 * display_painter(diagonal)(null);
 * ```
 * @module painter
 * @author Sourabh Raj Jaiswal
 */

import { EvaluatorRuntimeError } from '@sourceacademy/conductor/common';
import type { IChannel, IConduit } from '@sourceacademy/conductor/conduit';
import { BaseModulePlugin } from '@sourceacademy/conductor/module';
import type { IInterfacableEvaluator } from '@sourceacademy/conductor/runner';
import { DataType, type TypedValue } from '@sourceacademy/conductor/types';
import { attachModuleMethod } from '@sourceacademy/modules-lib/conductor/methods';
import { Canvas, toPoint } from './functions';
import { PAINTER_CHANNEL_ID, PAINTER_RUNNER_ID, type PainterChannelMessage, type PainterRenderMessage } from './protocol';

type TabLoader = {
  tabs: string[];
  loadTab: (tab: string) => Promise<void>;
};

export default class PainterModulePlugin extends BaseModulePlugin {
  id = PAINTER_RUNNER_ID;
  static override readonly channelAttach = [PAINTER_CHANNEL_ID];
  override readonly exportedNames = ['draw_line', 'display_painter'] as const;

  private readonly __canvas = new Canvas();
  private readonly __painterChannel: IChannel<PainterChannelMessage>;
  private readonly __tabLoader: TabLoader;
  private __waiting: PainterRenderMessage[] = [];
  private __tabLoaded = false;

  constructor(
    conduit: IConduit,
    [painterChannel]: IChannel<any>[],
    evaluator: IInterfacableEvaluator,
    tabLoader: TabLoader
  ) {
    if (!painterChannel) {
      throw new EvaluatorRuntimeError('Painter channel is required but was not provided.');
    }
    super(conduit, [painterChannel], evaluator);

    this.__painterChannel = painterChannel as IChannel<PainterChannelMessage>;
    this.__tabLoader = tabLoader;
    // The tab asks for what was drawn before it was listening
    this.__painterChannel.subscribe(message => {
      if (message.type === 'request') {
        this.__waiting.forEach(waiting => this.__painterChannel.send(waiting));
        this.__waiting = [];
      }
    });
  }

  private async __display(message: PainterRenderMessage): Promise<void> {
    const tabName = this.__tabLoader?.tabs[0];
    if (this.__tabLoaded || tabName === undefined) {
      this.__painterChannel.send(message);
      return;
    }
    this.__waiting.push(message);
    await this.__tabLoader.loadTab(tabName);
    this.__tabLoaded = true;
  }

  /**
   * Draws a line from one point to another. It shows once the painter that draws it is displayed
   * with {@link display_painter}.
   *
   * @param v_start the start of the line, a pair of an x and a y coordinate
   * @param v_end the end of the line, a pair of an x and a y coordinate
   * @example
   * ```
   * draw_line(pair(0, 0), pair(1, 1));
   * ```
   */
  async* draw_line(v_start: TypedValue<DataType>, v_end: TypedValue<DataType>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__canvas.draw([await toPoint(this.evaluator, v_start), await toPoint(this.evaluator, v_end)]);
    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Makes a painter displayable.
   *
   * @param painter a function of a frame that draws with {@link draw_line}
   * @returns a function that takes a frame, and shows what the painter draws in it
   * @example
   * ```
   * display_painter(painter)(frame);
   * ```
   */
  async* display_painter(painter: TypedValue<DataType.CLOSURE>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    const { evaluator } = this;
    const canvas = this.__canvas;
    const display = this.__display.bind(this);
    return await this.evaluator.closure_make(
      { args: [DataType.ANY], returnType: DataType.VOID },
      async function* (frame: TypedValue<DataType>) {
        const plot = yield* canvas.paint(evaluator, painter, frame);
        await display(plot);
        return { type: DataType.VOID, value: undefined };
      }
    );
  }
}

attachModuleMethod(PainterModulePlugin, 'draw_line', [DataType.ANY, DataType.ANY], DataType.VOID);
attachModuleMethod(PainterModulePlugin, 'display_painter', [DataType.CLOSURE], DataType.CLOSURE);
