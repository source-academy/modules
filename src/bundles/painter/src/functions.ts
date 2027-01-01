import { EvaluatorTypeError } from '@sourceacademy/conductor/common';
import { DataType, type IDataHandler, type TypedValue } from '@sourceacademy/conductor/types';
import type { PainterRenderMessage } from './protocol';

export type Point = [x: number, y: number];
export type Segment = [start: Point, end: Point];

/**
 * Reads a vector of SICP section 2.2.4: a pair of two numbers. Languages hand a pair over either
 * as a pair or as an array of length 2.
 */
export async function toPoint(evaluator: IDataHandler, vector: TypedValue<DataType>): Promise<Point> {
  let coordinates: TypedValue<DataType>[] = [];
  if (vector.type === DataType.PAIR) {
    coordinates = [await evaluator.pair_head(vector), await evaluator.pair_tail(vector)];
  } else if (vector.type === DataType.ARRAY) {
    const array = vector as TypedValue<DataType.ARRAY, DataType.VOID>;
    if (await evaluator.array_length(array) === 2) {
      coordinates = [await evaluator.array_get(array, 0), await evaluator.array_get(array, 1)];
    }
  }

  const [x, y] = coordinates;
  if (x?.type !== DataType.NUMBER || y?.type !== DataType.NUMBER) {
    throw new EvaluatorTypeError('draw_line expects a vector', 'pair of numbers', DataType[vector.type]);
  }
  return [x.value, y.value];
}

/**
 * Makes one Plotly trace out of the segments. The `null`s keep the segments apart.
 */
export function toPlot(segments: Segment[]): PainterRenderMessage {
  return {
    type: 'render',
    data: {
      type: 'scatter',
      mode: 'lines',
      x: segments.flatMap(([start, end]) => [start[0], end[0], null]),
      y: segments.flatMap(([start, end]) => [start[1], end[1], null])
    },
    layout: {
      xaxis: { visible: true },
      yaxis: { visible: true, scaleanchor: 'x' }
    }
  };
}

/**
 * Collects the lines that `draw_line` draws and turns those of one painter into a plot.
 */
export class Canvas {
  private __segments: Segment[] = [];

  draw(segment: Segment): void {
    this.__segments.push(segment);
  }

  /**
   * Applies the painter to the frame, and returns the plot of the lines it drew.
   */
  async* paint(
    evaluator: IDataHandler,
    painter: TypedValue<DataType.CLOSURE>,
    frame: TypedValue<DataType>
  ): AsyncGenerator<void, PainterRenderMessage, undefined> {
    const outer = this.__segments;
    this.__segments = [];
    try {
      yield* evaluator.closure_call_unchecked(painter, [frame]);
      return toPlot(this.__segments);
    } finally {
      this.__segments = outer;
    }
  }
}
