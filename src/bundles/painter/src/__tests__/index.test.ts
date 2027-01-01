import { DataType } from '@sourceacademy/conductor/types';
import {
  TestDataHandler,
  closureFromFunction,
  emptyListValue,
  numberValue,
  runAsyncGenerator
} from '@sourceacademy/modules-testplugin';
import { describe, expect, it } from 'vitest';
import { Canvas, toPlot, toPoint } from '../functions';

describe(toPoint, () => {
  it('reads a pair', async () => {
    const handler = new TestDataHandler();
    const vector = await handler.pair_make(numberValue(1), numberValue(2));
    await expect(toPoint(handler, vector)).resolves.toEqual([1, 2]);
  });

  it('reads an array of length 2', async () => {
    const handler = new TestDataHandler();
    const vector = await handler.array_make(DataType.NUMBER, 2, numberValue(3));
    await expect(toPoint(handler, vector)).resolves.toEqual([3, 3]);
  });

  it('rejects anything else', async () => {
    const handler = new TestDataHandler();
    await expect(toPoint(handler, numberValue(1))).rejects.toThrow('draw_line expects a vector');
  });
});

describe(toPlot, () => {
  it('keeps the segments apart', () => {
    expect(toPlot([[[0, 1], [2, 3]], [[4, 5], [6, 7]]]).data).toMatchObject({
      x: [0, 2, null, 4, 6, null],
      y: [1, 3, null, 5, 7, null]
    });
  });
});

describe(Canvas, () => {
  it('plots only what the painter drew', async () => {
    const handler = new TestDataHandler();
    const canvas = new Canvas();
    const painter = await closureFromFunction(
      handler,
      { args: [DataType.EMPTY_LIST] as const, returnType: DataType.VOID },
      () => canvas.draw([[0, 0], [1, 1]])
    );
    canvas.draw([[5, 5], [6, 6]]);

    for (let i = 0; i < 2; i++) {
      const plot = await runAsyncGenerator(canvas.paint(handler, painter, emptyListValue()));
      expect(plot.data).toMatchObject({ x: [0, 1, null], y: [0, 1, null] });
    }
  });
});
