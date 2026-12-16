/**
 * Thrown internally by `Program.fixedUpdate()`/caught by `World.step()` - never crosses the
 * Conductor evaluator boundary itself. A plain `Error` subclass carries the explanation
 * between these two components without an evaluator dependency.
 */
export class ProgramError extends Error {
  constructor(public readonly explanation: string) {
    super(explanation);
    this.name = 'ProgramError';
  }
}
