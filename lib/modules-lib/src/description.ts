/**
 * Language-neutral types for module exports, including function signatures and named opaque types.
 * Typed languages use these descriptions to check imports. Define a JSON-serializable description
 * beside the bundle's plugin and validate it with {@link checkDescription}.
 * @module description
 */

/** The version of the format. A consumer rejects a version that it does not know. */
export const DESCRIPTION_VERSION = 1;

/** The type of a value that a module's function takes or returns. */
export type TypeDescription =
  | 'number'
  | 'integer'
  | 'string'
  | 'boolean'
  | 'void'
  /** A value of any type, which the function only inspects (`is_tree`): a program can only pass it on. */
  | 'any'
  /**
   * A value that the module defines and that a program can only pass back to it, by the name of its type;
   * with the types that it is applied to, if the type has type parameters (`BinaryTree[A]`).
   */
  | { opaque: string, arguments?: TypeDescription[] }
  /** A type parameter of the function that this type is a part of (`A` in `entry[A]`). */
  | { parameter: string }
  | { list: TypeDescription }
  | { pair: [TypeDescription, TypeDescription] }
  | { array: TypeDescription }
  | { function: { params: TypeDescription[], returns: TypeDescription } };

export interface ParameterDescription {
  name: string;
  type: TypeDescription;
}

/** An opaque type that has type parameters: a `BinaryTree[A]`. */
export interface GenericOpaqueType {
  name: string;
  typeParameters: string[];
}

export interface FunctionDescription {
  name: string;
  /** The type parameters of a function that works for several types (`make_tree[A]`). */
  typeParameters?: string[];
  params: ParameterDescription[];
  returns: TypeDescription;
}

export interface ModuleDescription {
  version: typeof DESCRIPTION_VERSION;
  /** The name that a program imports: `rune`. */
  module: string;
  /** The opaque types that the module defines: a name (`Rune`), or a name with type parameters. */
  opaqueTypes: (string | GenericOpaqueType)[];
  functions: FunctionDescription[];
  constants: { name: string, type: TypeDescription }[];
}

/** Creates a reference to a named opaque type, with optional type arguments. */
export const opaque = (name: string, ...args: TypeDescription[]): TypeDescription => args.length ? { opaque: name, arguments: args } : { opaque: name };
export const parameter = (name: string): TypeDescription => ({ parameter: name });
export const fun = (params: TypeDescription[], returns: TypeDescription): TypeDescription => ({
  function: { params, returns }
});
/**
 * Creates a function description from named parameters and types.
 * @param name the exported function name
 * @param params the parameter names and types, in argument order
 * @param returns the return type
 * @param typeParameters the names of any generic type parameters
 * @returns the function description
 */
export function fn(
  name: string,
  params: [string, TypeDescription][],
  returns: TypeDescription,
  typeParameters?: string[]
): FunctionDescription {
  return {
    name,
    ...typeParameters ? { typeParameters } : {},
    params: params.map(([paramName, type]) => ({ name: paramName, type })),
    returns
  };
}

/** Which way a value goes: `in` is what a program passes to the module, `out` what it receives. */
type Direction = 'in' | 'out';

function typeProblems(
  type: TypeDescription,
  opaqueTypes: ReadonlyMap<string, number>,
  parameters: ReadonlySet<string>,
  direction: Direction,
  where: string
): string[] {
  if (typeof type === 'string') {
    // A number that a module returns is a float: the runtime has no integers in the module interface.
    if (type === 'integer' && direction === 'out') {
      return [`${where}: integer is for a parameter that must be whole: a result is a number`];
    }
    return [];
  }
  if ('opaque' in type) {
    const arity = opaqueTypes.get(type.opaque);
    if (arity === undefined) return [`${where}: the opaque type ${type.opaque} is not declared`];
    const given = type.arguments ?? [];
    if (given.length !== arity) {
      return [`${where}: the opaque type ${type.opaque} has ${arity} type parameters, not ${given.length}`];
    }
    return given.flatMap(each => typeProblems(each, opaqueTypes, parameters, direction, where));
  }
  if ('parameter' in type) {
    return parameters.has(type.parameter) ? [] : [`${where}: the type parameter ${type.parameter} is not declared`];
  }
  if ('list' in type) return typeProblems(type.list, opaqueTypes, parameters, direction, where);
  if ('array' in type) return typeProblems(type.array, opaqueTypes, parameters, direction, where);
  if ('pair' in type) {
    return type.pair.flatMap(each => typeProblems(each, opaqueTypes, parameters, direction, where));
  }
  // A function type turns its parameters around: a callback that a program passes in is given a value
  // that the program receives.
  const turned: Direction = direction === 'in' ? 'out' : 'in';
  return [
    ...type.function.params.flatMap(each => typeProblems(each, opaqueTypes, parameters, turned, where)),
    ...typeProblems(type.function.returns, opaqueTypes, parameters, direction, where)
  ];
}

/**
 * Validates a module description's format, names and types.
 * @param description the module description to validate
 * @returns validation errors, or an empty array if the description is valid
 */
export function validateDescription(description: ModuleDescription): string[] {
  const problems: string[] = [];
  if (description.version !== DESCRIPTION_VERSION) {
    problems.push(`version ${String(description.version)} is not ${DESCRIPTION_VERSION}`);
  }
  const opaqueTypes = new Map<string, number>();
  for (const type of description.opaqueTypes) {
    const { name, typeParameters } = typeof type === 'string' ? { name: type, typeParameters: [] } : type;
    if (opaqueTypes.has(name)) problems.push(`the opaque type ${name} is declared twice`);
    opaqueTypes.set(name, typeParameters.length);
  }
  const seen = new Set<string>();
  for (const name of [...description.functions.map(each => each.name), ...description.constants.map(each => each.name)]) {
    if (seen.has(name)) problems.push(`${name} is described twice`);
    seen.add(name);
  }
  for (const { name, params, returns, typeParameters = [] } of description.functions) {
    const parameters = new Set(typeParameters);
    for (const param of params) {
      problems.push(...typeProblems(param.type, opaqueTypes, parameters, 'in', `${name}(${param.name})`));
    }
    problems.push(...typeProblems(returns, opaqueTypes, parameters, 'out', `${name} (result)`));
  }
  for (const { name, type } of description.constants) {
    problems.push(...typeProblems(type, opaqueTypes, new Set(), 'out', name));
  }
  return problems;
}

/**
 * Validates a module description and checks that it describes exactly the plugin's exports.
 * @param description the module description to validate
 * @param exportedSymbols the names from `exports` after `initialise()`, including dynamic exports
 * @returns validation errors, or an empty array if the description is valid and matches the exports
 */
export function checkDescription(description: ModuleDescription, exportedSymbols: readonly string[]): string[] {
  const described = new Set([...description.functions.map(each => each.name), ...description.constants.map(each => each.name)]);
  const exported = new Set(exportedSymbols);
  return [
    ...validateDescription(description),
    ...[...exported].filter(name => !described.has(name)).map(name => `${name} is exported but not described`),
    ...[...described].filter(name => !exported.has(name)).map(name => `${name} is described but not exported`)
  ];
}
