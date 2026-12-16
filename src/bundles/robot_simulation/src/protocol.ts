/**
 * Connects worker-owned physics and robot execution to main-thread rendering.
 * The RobotSimulation tab owns WebGL, the canvas and camera controls.
 *
 * - {@link ROBOT_SIMULATION_CONTROL_CHANNEL_ID} carries infrequent RPC calls for console output,
 *   world state and sensor panels.
 * - {@link ROBOT_SIMULATION_STATE_CHANNEL_ID} carries entity descriptors and per-tick transforms.
 *   Transform buffers are transferred directly with `IChannel.send` to avoid RPC structured cloning.
 */
export const ROBOT_SIMULATION_CONTROL_CHANNEL_ID = 'sourceacademy-robot-simulation-control-channel';
export const ROBOT_SIMULATION_STATE_CHANNEL_ID = 'sourceacademy-robot-simulation-state-channel';
export const ROBOT_SIMULATION_TAB_NAME = 'RobotSimulation';

export type EntityDimension = { width: number, height: number, length: number };

/**
 * What the tab should actually draw for one entity. The module only ever produces a bare
 * `THREE.Object3D` transform node for physics/game-logic purposes (see SceneRegistry) - it has no
 * geometry, material, or texture of its own, since building any of those in the worker would be
 * pointless (nothing there can render them). This descriptor is the one-time (per entity) message
 * that tells the tab what real THREE object to build and keep positioned at that node's transform.
 */
export type EntityDescriptor =
  | { kind: 'cuboid', dimension: EntityDimension, color: string }
  | { kind: 'paper', width: number, height: number, url: string }
  | { kind: 'gltf', url: string, dimension: EntityDimension, offsetY: number };

/** Module -> tab: a new entity was added to the scene registry. Replayed in full to a tab that
 *   (re)connects after entities already exist - mirrors csg/rune's render backlog replay.
 */
export interface EntitySpawnedMessage {
  kind: 'entity-spawned';
  id: number;
  descriptor: EntityDescriptor;
}

/** Module -> tab: every tracked entity's current transform, laid out as
 * `[id, px, py, pz, qx, qy, qz, qw] * N` in a single `Float32Array` - sent as a transferable, not
 *   cloned, since this goes out once per physics tick (~20Hz).
 */
export interface StateSnapshotMessage {
  kind: 'state-snapshot';
  buffer: ArrayBuffer;
}

/**
 * Module -> tab: the source text of the robot's control program, sent by `createPythonCSE` so the
 * tab's embedded editor shows what is actually running. Overwrites whatever the editor held
 * (including text it restored from `localStorage`). The module remembers the latest one and
 * replays it on `request-replay`, like entity spawns, for a tab that connects after setup ran.
 */
export interface EditorCodeMessage {
  kind: 'editor-code';
  code: string;
}

/** Tab -> module: replay every entity spawned so far (a tab that just mounted / reconnected),
 *   mirrors csg/rune's `{ type: 'request' }`.
 */
export interface RequestReplayMessage {
  kind: 'request-replay';
}

export type StateChannelMessage = EntitySpawnedMessage | StateSnapshotMessage | EditorCodeMessage | RequestReplayMessage;

export type WorldStateName = 'unintialized' | 'loading' | 'ready' | 'running' | 'error';

export interface SensorSnapshot {
  leftMotorVelocity: number;
  rightMotorVelocity: number;
  colorSensor: { r: number, g: number, b: number };
  ultrasonicDistanceCm: number;
}

/**
 * Host-side (tab, browser main thread) operations the robot_simulation module invokes over
 * {@link ROBOT_SIMULATION_CONTROL_CHANNEL_ID} via Conductor's `makeRpc` - mirrors
 * `PixNFlixTabRpc`/`SoundTabRpc`. `$`-prefixed methods are fire-and-forget.
 */
export interface RobotSimulationTabRpc {
  $consoleLog(message: string, level: 'error' | 'source'): void;
  $worldStateChanged(state: WorldStateName): void;
  $sensorSnapshot(snapshot: SensorSnapshot): void;
}

/**
 * Defines tab-to-module operations on the bidirectional control RPC channel.
 * The embedded editor shares a tab with the 3D view because the frontend displays only one tab at
 * a time; a separate REPL tab could not remain visible beside the simulation.
 */
export interface RobotSimulationModuleRpc {
  /** Runs `code` as the robot's control program against the shared REPL `pyContext`, replacing
   * whatever the previous run (or the `createPythonCSE` program) left ticking. Silently
   * a no-op (logged, not thrown - there is no caller/evaluator boundary here to catch or display a
   * throw) if no World exists yet (the embedded editor's Run button was clicked before the main
   *     program set one up).
   */
  $runReplCode(code: string): void;
}
