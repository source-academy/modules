/**
 * Formats evaluator-owned values for REPL output.
 * IDataHandler has no language-specific display operation, so pairs and arrays are traversed
 * structurally. Closures and opaque values use placeholders because their contents are unavailable.
 * @module repl
 */
import { DataType, type IDataHandler, type TypedValue } from '@sourceacademy/conductor/types';

/** Bounds recursion depth on self-referential pair/array structures. */
const MAX_DEPTH = 64;
/**
 * Bounds total nodes visited, in addition to MAX_DEPTH - a pair whose head AND tail both cycle
 * back (e.g. via set_head/set_tail) branches on every level, so a depth cap alone still allows up
 * to 2^MAX_DEPTH calls before it kicks in. This budget is shared across the whole traversal (not
 * per-branch), so a wide/cyclic structure exhausts it long before that.
 */
const MAX_NODES = 10_000;

type Budget = { remaining: number };

/**
 * Whether an evaluator's result is "no value" and the Repl tab should show nothing for the run,
 * like Python's REPL does for `None`. A Python `None` crosses the Conductor boundary as
 * DataType.EMPTY_LIST (it has no type of its own - see issue #877), and a function without a
 * result as DataType.VOID; rendering either as text would show a bare `null` or `undefined` after
 * every run of an evaluator that, say, displays its own output.
 */
export function hasNothingToDisplay(value: TypedValue<DataType>): boolean {
  return value.type === DataType.VOID || value.type === DataType.EMPTY_LIST;
}

export async function stringifyReplValue(evaluator: IDataHandler, value: TypedValue<DataType>): Promise<string> {
  return stringifyReplValueDepth(evaluator, value, 0, { remaining: MAX_NODES });
}

async function stringifyReplValueDepth(
  evaluator: IDataHandler,
  value: TypedValue<DataType>,
  depth: number,
  budget: Budget
): Promise<string> {
  if (depth > MAX_DEPTH || budget.remaining <= 0) return '...';
  budget.remaining -= 1;

  switch (value.type) {
    case DataType.VOID:
      return 'undefined';
    case DataType.BOOLEAN:
    case DataType.NUMBER:
    case DataType.INTEGER:
      return String(value.value);
    case DataType.CONST_STRING:
      return value.value;
    case DataType.EMPTY_LIST:
      return 'null';
    case DataType.PAIR: {
      const pair = value as TypedValue<DataType.PAIR>;
      const head = await evaluator.pair_head(pair);
      const tail = await evaluator.pair_tail(pair);
      return `[${await stringifyReplValueDepth(evaluator, head, depth + 1, budget)}, ${await stringifyReplValueDepth(evaluator, tail, depth + 1, budget)}]`;
    }
    case DataType.ARRAY: {
      const length = await evaluator.array_length(value);
      const parts: string[] = [];
      for (let i = 0; i < length; i += 1) {
        parts.push(await stringifyReplValueDepth(evaluator, await evaluator.array_get(value, i), depth + 1, budget));
      }
      return `[${parts.join(', ')}]`;
    }
    case DataType.CLOSURE:
      return '<function>';
    case DataType.OPAQUE:
      return '<value>';
    default:
      return String((value as TypedValue<DataType.NUMBER>).value);
  }
}
