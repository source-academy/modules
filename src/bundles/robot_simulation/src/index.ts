/**
 * The `robot_simulation` module sets up and controls an EV3 robot in the RobotSimulation tab.
 * There are two programs: setup code creates the scene, and robot control code moves the robot
 * and reads its sensors.
 *
 * ### Start with the default scene
 *
 * Run setup code in Source, Python or Scheme. This Source example starts the default robot and floor,
 * then adds a wall and a floor marking:
 *
 * ```js
 * import {
 *   init_default_simulation, add_wall, add_color_patch
 * } from 'robot_simulation';
 *
 * init_default_simulation();
 * add_wall(1, 1, 1, 0.1, 0.2);
 * add_color_patch('red', 0, 0.5, 0.2, 0.2);
 * ```
 *
 * Call {@link !init_default_simulation} before `add_wall`, {@link !add_paper} or `add_color_patch`.
 * The simulation starts immediately; it does not wait for you to open the tab.
 *
 * ### Run robot control code
 *
 * Enter Python code in the RobotSimulation tab's editor, then press its Run button.
 * The `ev3_*` functions are already available there. Do not import the module inside robot control code.
 *
 * ```py
 * ev3_runToRelativePosition(ev3_motorA(), 360, 180)
 * ev3_runToRelativePosition(ev3_motorB(), 360, 180)
 * ev3_pause(2500)
 * ```
 *
 * Motor positions are relative turns measured in degrees, and speed is measured in degrees per second.
 * A movement call returns before the movement finishes. {@link !ev3_pause} waits in milliseconds
 * while the simulation continues. The default robot uses motor ports A and B.
 *
 * The color sensor provides red, green and blue readings from 0 to 255.
 * The ultrasonic sensor provides distance in centimeters.
 * Use the matching sensor getter before asking for a reading.
 *
 * ### Floor images and detectable markings
 *
 * {@link !add_paper} displays a decorative image. The robot cannot collide with it
 * or detect it with the color sensor.
 * Use {@link !add_color_patch} for a colored floor marking the sensor must detect.
 * For the default-scene helpers, x and y describe positions on the floor and lengths use meters.
 * Check each function's parameter descriptions when using lower-level 3D constructors.
 *
 * ### Build a custom scene
 *
 * Use {@link !init_simulation} with a function that returns a World.
 * Create the physics, World, floor and robot with the corresponding creation functions,
 * then add the floor and robot to the World with {@link !addControllerToWorld}.
 * Save the World and EV3 under `'world'` and `'ev3'` with {@link !saveToContext}
 * so the robot functions can find them.
 *
 * To supply Python control code from setup, create it with {@link !createPythonCSE}
 * and add that controller to the World. That code also appears in the tab's editor.
 * Only one such setup program can be created per simulation.
 * Running code from the editor replaces the active robot program.
 *
 * @module robot_simulation
 * @author Joel Chan
 */
import { EvaluatorParameterTypeError, EvaluatorRuntimeError } from '@sourceacademy/conductor/common';
import { makeRpc, type IChannel, type IConduit } from '@sourceacademy/conductor/conduit';
import { BaseModulePlugin } from '@sourceacademy/conductor/module';
import type { IInterfacableEvaluator } from '@sourceacademy/conductor/runner';
import { DataType, type TypedValue } from '@sourceacademy/conductor/types';
import { attachModuleMethod } from '@sourceacademy/modules-lib/conductor/methods';

import { Cuboid, type CuboidConfig } from './controllers/environment/Cuboid';
import { Paper } from './controllers/environment/Paper';
import type { Motor } from './controllers/ev3/components/Motor';
import { ev3Config } from './controllers/ev3/ev3/default/config';
import { createDefaultEv3, type DefaultEv3 } from './controllers/ev3/ev3/default/ev3';
import type { ColorSensor } from './controllers/ev3/sensor/ColorSensor';
import type { UltrasonicSensor } from './controllers/ev3/sensor/UltrasonicSensor';
import { Program } from './controllers/program/Program';
import { createRobotPythonContext } from './controllers/program/pythonRuntime';
import {
  EntityFactory,
  Physics,
  RobotConsole,
  SceneRegistry,
  Timer,
  World,
  type Controller,
} from './engine';
import type { Dimension, SimpleVector } from './engine/Math/Vector';
import { createEv3Functions, type Ev3Functions } from './ev3_functions';
import {
  ROBOT_SIMULATION_CONTROL_CHANNEL_ID,
  ROBOT_SIMULATION_STATE_CHANNEL_ID,
  ROBOT_SIMULATION_TAB_NAME,
  type RobotSimulationModuleRpc,
  type RobotSimulationTabRpc,
  type StateChannelMessage,
} from './protocol';

type RobotSimulationTabLoader = {
  tabs: string[];
  loadTab: (tab: string) => void;
};

export default class RobotSimulationModulePlugin extends BaseModulePlugin {
  id = 'robot_simulation';
  static override channelAttach = [ROBOT_SIMULATION_CONTROL_CHANNEL_ID, ROBOT_SIMULATION_STATE_CHANNEL_ID];
  override exportedNames = [
    'createCustomPhysics',
    'createPhysics',
    'createTimer',
    'createRobotConsole',
    'createWorld',
    'createCuboid',
    'createFloor',
    'createWall',
    'createPaper',
    'createEv3',
    'createPythonCSE',
    'addControllerToWorld',
    'saveToContext',
    'init_simulation',
    'init_default_simulation',
    'add_wall',
    'add_paper',
    'add_color_patch',
    'ev3_motorA',
    'ev3_motorB',
    'ev3_motorC',
    'ev3_motorD',
    'ev3_runToRelativePosition',
    'ev3_pause',
    'ev3_colorSensor',
    'ev3_colorSensorRed',
    'ev3_colorSensorGreen',
    'ev3_colorSensorBlue',
    'ev3_ultrasonicSensor',
    'ev3_ultrasonicSensorDistance',
  ] as const;

  private readonly __tabRpc: RobotSimulationTabRpc;
  private readonly __stateChannel: IChannel<StateChannelMessage>;
  private readonly __tabLoader: RobotSimulationTabLoader | undefined;
  private readonly __sceneRegistry = new SceneRegistry();
  private readonly __ev3Fns: Ev3Functions;
  private __tabLoaded = false;
  /** The latest control program text `createPythonCSE` was given, replayed to a tab that connects
   *     after setup ran - see EditorCodeMessage.
   */
  private __editorCode: string | undefined;
  /** The one `Program` `createPythonCSE` may make - stopped by `__runReplCode` so that running code
   *     from the tab's editor replaces it rather than driving the robot alongside it.
   */
  private __setupProgram: Program | undefined;

  /** What `saveToContext`/the `ev3_*` API read/write - one plugin instance per run, so this
   *     replaces the pre-migration `context.moduleContexts.robot_simulation.state`.
   */
  private readonly __state: Record<string, unknown> = {};

  constructor(
    conduit: IConduit,
    [controlChannel, stateChannel]: IChannel<any>[],
    evaluator: IInterfacableEvaluator,
    tabLoader?: RobotSimulationTabLoader
  ) {
    if (!controlChannel || !stateChannel) {
      throw new EvaluatorRuntimeError('Robot simulation control/state channels are required but were not provided.');
    }
    super(conduit, [controlChannel, stateChannel], evaluator);

    this.__tabLoader = tabLoader;
    this.__tabRpc = makeRpc<RobotSimulationModuleRpc, RobotSimulationTabRpc>(controlChannel, {
      $runReplCode: code => {
        try {
          this.__runReplCode(code);
        } catch (error) {
          // No live World yet (e.g. the embedded editor's Run button was clicked before the main
          // program ran) - there is no evaluator/caller boundary here to surface this to. The
          // World-state readout already shown in this same tab makes "nothing is running yet"
          // obvious without one.
          console.warn('robot_simulation: could not run code from the RobotSimulation tab\'s embedded editor', error);
        }
      },
    });
    this.__stateChannel = stateChannel as IChannel<StateChannelMessage>;
    this.__sceneRegistry.setSpawnListener(message => this.__stateChannel.send(message));
    this.__ev3Fns = createEv3Functions({
      getWorld: () => this.__getWorldFromContext(),
      getEv3: () => this.__getEv3FromContext(),
    });

    // A tab that (re)connects after entities already exist needs the full backlog replayed -
    // mirrors csg/rune's `{ type: 'request' }` handling.
    this.__stateChannel.subscribe(message => {
      if (message.kind === 'request-replay') {
        this.__sceneRegistry.replaySpawns();
        if (this.__editorCode !== undefined) {
          this.__stateChannel.send({ kind: 'editor-code', code: this.__editorCode });
        }
      }
    });
  }

  private __ensureTabLoaded(): void {
    if (this.__tabLoaded || this.__tabLoader === undefined) return;
    const tabName = this.__tabLoader.tabs.find(tab => tab === ROBOT_SIMULATION_TAB_NAME);
    if (tabName === undefined) return;
    this.__tabLoader.loadTab(tabName);
    this.__tabLoaded = true;
  }

  private __getWorldFromContext(): World {
    const world = this.__state.world;
    if (world === undefined) {
      throw new EvaluatorRuntimeError('World not initialized');
    }
    return world as World;
  }

  private __getEv3FromContext(): DefaultEv3 {
    const ev3 = this.__state.ev3;
    if (ev3 === undefined) {
      throw new EvaluatorRuntimeError('ev3 not initialized');
    }
    return ev3 as DefaultEv3;
  }

  private async __getOpaque<T>(value: TypedValue<DataType.OPAQUE>): Promise<T> {
    return (await this.evaluator.opaque_get(value)) as T;
  }

  private __createCuboid(
    physics: Physics,
    position: SimpleVector,
    dimension: Dimension,
    mass: number,
    color: number | string,
    bodyType: string
  ): Cuboid {
    if (!EntityFactory.isRigidBodyType(bodyType)) {
      throw new EvaluatorParameterTypeError('createCuboid', 'bodyType', '"fixed" or "dynamic"', bodyType);
    }
    const config: CuboidConfig = { position, dimension, mass, color, type: bodyType };
    return new Cuboid(physics, this.__sceneRegistry, config);
  }

  /** Wires a freshly-created World's console/state/physics events into the tab - see
   * protocol.ts's doc comment for why everything DOM-facing goes over these channels instead of
   *     this module touching anything itself.
   */
  private __hookWorld(world: World): void {
    world.addEventListener('worldStateChange', () => this.__tabRpc.$worldStateChanged(world.state));

    const originalLog = world.robotConsole.log.bind(world.robotConsole);
    world.robotConsole.log = (message, level) => {
      originalLog(message, level);
      this.__tabRpc.$consoleLog(message, level);
    };

    world.physics.addEventListener('afterPhysicsUpdate', () => this.__pushSnapshot());
  }

  private __pushSnapshot(): void {
    // `.buffer` is freshly allocated by `new Float32Array(...)` inside `snapshot()`, so it is
    // always a plain ArrayBuffer - its declared type is only wider (ArrayBufferLike) because a
    // typed array could in general wrap a SharedArrayBuffer instead.
    const buffer = this.__sceneRegistry.snapshot().buffer as ArrayBuffer;
    this.__stateChannel.send({ kind: 'state-snapshot', buffer }, [buffer]);

    const ev3 = this.__state.ev3 as DefaultEv3 | undefined;
    if (!ev3) return;
    this.__tabRpc.$sensorSnapshot({
      leftMotorVelocity: ev3.get('leftMotor').motorVelocity,
      rightMotorVelocity: ev3.get('rightMotor').motorVelocity,
      colorSensor: ev3.get('colorSensor').sense(),
      ultrasonicDistanceCm: ev3.get('ultrasonicSensor').sense(),
    });
  }

  // [Configuration]

  /**
   * Creates a physics world with custom gravity and timestep - use `createPhysics` instead for the
   * usual Earth-like defaults.
   * @param gravity Downward acceleration, in m/s².
   * @param timestep Simulated seconds advanced per physics step.
   * @category Scene Setup
   */
  async* createCustomPhysics(
    gravity: TypedValue<DataType.NUMBER>,
    timestep: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const physics = new Physics({ gravity: { x: 0, y: gravity.value, z: 0 }, timestep: timestep.value });
    return await this.evaluator.opaque_make(physics, true);
  }

  /** Creates a physics world with Earth-like gravity and a default timestep.
   * @category Scene Setup
   */
  async* createPhysics(): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const physics = new Physics({ gravity: { x: 0, y: -9.81, z: 0 }, timestep: 1 / 20 });
    return await this.evaluator.opaque_make(physics, true);
  }

  /** Creates a timer, used by `createWorld` to track simulated time.
   * @category Scene Setup
   */
  async* createTimer(): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    return await this.evaluator.opaque_make(new Timer(), true);
  }

  /** Creates a Robot Console (the panel the EV3's `print()` output/errors go to), used by
   * `createWorld`.
   * @category Scene Setup
   */
  async* createRobotConsole(): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    return await this.evaluator.opaque_make(new RobotConsole(), true);
  }

  /**
   * Creates the simulation World from the pieces `createPhysics`/`createTimer`/`createRobotConsole`
   * built - the object `init_simulation`'s callback must return.
   * @category Scene Setup
   */
  async* createWorld(
    physics: TypedValue<DataType.OPAQUE>,
    timer: TypedValue<DataType.OPAQUE>,
    robotConsole: TypedValue<DataType.OPAQUE>
  ): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const world = new World(
      await this.__getOpaque<Physics>(physics),
      await this.__getOpaque<Timer>(timer),
      await this.__getOpaque<RobotConsole>(robotConsole)
    );
    return await this.evaluator.opaque_make(world, true);
  }

  /**
   * Creates a solid box in the scene - the general-purpose building block `createFloor`/`createWall`
   * are thin presets of.
   * @param physics The physics world to add the box to.
   * @param position_x X position, in metres.
   * @param position_y Y (vertical) position, in metres.
   * @param position_z Z position, in metres.
   * @param width Box width, in metres.
   * @param length Box length, in metres.
   * @param height Box height, in metres.
   * @param mass Box mass, in kg (ignored for a `"fixed"` body).
   * @param color Any CSS color string.
   * @param bodyType `"fixed"` (immovable) or `"dynamic"` (affected by physics).
   * @category Scene Setup
   */
  async* createCuboid(
    physics: TypedValue<DataType.OPAQUE>,
    position_x: TypedValue<DataType.NUMBER>,
    position_y: TypedValue<DataType.NUMBER>,
    position_z: TypedValue<DataType.NUMBER>,
    width: TypedValue<DataType.NUMBER>,
    length: TypedValue<DataType.NUMBER>,
    height: TypedValue<DataType.NUMBER>,
    mass: TypedValue<DataType.NUMBER>,
    color: TypedValue<DataType.CONST_STRING>,
    bodyType: TypedValue<DataType.CONST_STRING>
  ): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const cuboid = this.__createCuboid(
      await this.__getOpaque<Physics>(physics),
      { x: position_x.value, y: position_y.value, z: position_z.value },
      { width: width.value, length: length.value, height: height.value },
      mass.value,
      color.value,
      bodyType.value
    );
    return await this.evaluator.opaque_make(cuboid, true);
  }

  /** Creates the default 20x20m white floor.
   * @param physics The physics world to add the floor to.
   * @category Scene Setup
   */
  async* createFloor(physics: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const floor = this.__createCuboid(
      await this.__getOpaque<Physics>(physics),
      { x: 0, y: -0.5, z: 0 },
      { width: 20, length: 20, height: 1 },
      1,
      'white',
      'fixed'
    );
    return await this.evaluator.opaque_make(floor, true);
  }

  /**
   * Creates a fixed yellow wall - for a customised `World` built with `createWorld`/`init_simulation`
   * rather than `init_default_simulation`. Use `add_wall` instead once the default simulation is
   * already running.
   * @param physics The physics world to add the wall to.
   * @param x X position, in metres.
   * @param y Y position, in metres (note: not vertical - this is a floor-plane coordinate, matching
   * `add_wall`).
   * @param width Wall width, in metres.
   * @param length Wall length, in metres.
   * @param height Wall height, in metres.
   * @category Scene Setup
   */
  async* createWall(
    physics: TypedValue<DataType.OPAQUE>,
    x: TypedValue<DataType.NUMBER>,
    y: TypedValue<DataType.NUMBER>,
    width: TypedValue<DataType.NUMBER>,
    length: TypedValue<DataType.NUMBER>,
    height: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const wall = this.__createCuboid(
      await this.__getOpaque<Physics>(physics),
      { x: x.value, y: height.value / 2, z: y.value },
      { width: width.value, length: length.value, height: height.value },
      1,
      'yellow',
      'fixed'
    );
    return await this.evaluator.opaque_make(wall, true);
  }

  /**
   * Creates a decorative floor image for a custom world built with {@link createWorld}.
   * The robot cannot collide with the image or detect it with its color sensor.
   * Use {@link add_paper} to add an image to a running default simulation.
   * @param url An image URL to texture the overlay with.
   * @param width Overlay width, in metres.
   * @param height Overlay height, in metres.
   * @param x X position, in metres.
   * @param y Y position, in metres.
   * @param rotation Rotation, in degrees.
   * @returns the floor image controller
   * @category Scene Setup
   */
  async* createPaper(
    url: TypedValue<DataType.CONST_STRING>,
    width: TypedValue<DataType.NUMBER>,
    height: TypedValue<DataType.NUMBER>,
    x: TypedValue<DataType.NUMBER>,
    y: TypedValue<DataType.NUMBER>,
    rotation: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const paper = new Paper(this.__sceneRegistry, {
      url: url.value,
      dimension: { width: width.value, height: height.value },
      position: { x: x.value, y: y.value },
      rotation: (rotation.value * Math.PI) / 180,
    });
    return await this.evaluator.opaque_make(paper, true);
  }

  /** Creates the EV3 robot with its default chassis/motors/sensors.
   * @param physics The physics world to spawn the EV3 into.
   * @category Scene Setup
   */
  async* createEv3(physics: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const ev3 = createDefaultEv3(await this.__getOpaque<Physics>(physics), this.__sceneRegistry, ev3Config);
    return await this.evaluator.opaque_make(ev3, true);
  }

  /**
   * Creates a Program Object running Python. The program can call the `ev3_*` functions directly
   * by name. Module imports are not supported. `print(...)` goes to the simulation's Robot Console
   * panel.
   *
   * A robot runs one program at a time, so this may only be called once per simulation - a second
   * call throws rather than leaving two programs driving the same motors.
   *
   * Also shows `code` in the RobotSimulation tab's embedded editor (overwriting whatever it held),
   * so the editor shows what is running. Running code from that editor afterwards replaces this
   * program.
   *
   * @param code The robot's control program, written in Python (SICPy §4).
   * @category Control Program
   */
  async* createPythonCSE(code: TypedValue<DataType.CONST_STRING>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    if (this.__setupProgram !== undefined) {
      throw new EvaluatorRuntimeError('createPythonCSE: a robot runs one program at a time, so it can only be called once per simulation');
    }
    const pyContext = createRobotPythonContext(this.__ev3Fns, () => this.__getWorldFromContext());
    const program = new Program(code.value, undefined, pyContext);
    this.__setupProgram = program;
    this.__editorCode = code.value;
    this.__stateChannel.send({ kind: 'editor-code', code: code.value });
    return await this.evaluator.opaque_make(program, true);
  }

  /** Adds a controller (e.g. from `createFloor`/`createWall`/`createEv3`/`createPythonCSE`) to a
   * World built with `createWorld`.
   * @category Scene Setup
   */
  async* addControllerToWorld(
    controller: TypedValue<DataType.OPAQUE>,
    world: TypedValue<DataType.OPAQUE>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    const worldValue = await this.__getOpaque<World>(world);
    worldValue.addController(await this.__getOpaque<Controller>(controller));
    return { type: DataType.VOID, value: undefined };
  }

  /** Saves a value (e.g. the World or EV3) under `key` so the `ev3_*` API can find it later - the
   * `world`/`ev3` keys specifically are what `init_simulation` needs a custom setup to have saved.
   * @category Scene Setup
   */
  async* saveToContext(
    key: TypedValue<DataType.CONST_STRING>,
    value: TypedValue<DataType.OPAQUE>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__state[key.value] = await this.evaluator.opaque_get(value);
    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Initialize the simulation world. The callback takes no parameters and returns a world created
   * by `createWorld` (with controllers already added via `addControllerToWorld`). The simulation
   * is running when `init_simulation` returns, even if the RobotSimulation tab is closed.
   *
   * For the common case (no customisation needed), use `init_default_simulation` instead.
   * @category Scene Setup
   */
  async* init_simulation(
    worldFactory: TypedValue<DataType.CLOSURE>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    if (this.__state.world !== undefined) {
      return { type: DataType.VOID, value: undefined };
    }
    this.__ensureTabLoaded();

    const result = yield* this.evaluator.closure_call_unchecked(
      worldFactory as TypedValue<DataType.CLOSURE, DataType.OPAQUE>,
      []
    );
    if (result.type !== DataType.OPAQUE) {
      throw new EvaluatorRuntimeError('init_simulation: the callback must return a World (see createWorld)');
    }
    const world = (await this.evaluator.opaque_get(result)) as World;

    this.__hookWorld(world);
    await world.init();
    world.start();

    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Creates and starts a default world with physics, a floor and an EV3 robot.
   * Enter Python control code in the RobotSimulation tab and press Run.
   * Use init_simulation with a custom world for different physics or scene objects.
   * @category Scene Setup
   */
  async* init_default_simulation(): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    if (this.__state.world !== undefined) {
      return { type: DataType.VOID, value: undefined };
    }
    this.__ensureTabLoaded();

    const physics = new Physics({ gravity: { x: 0, y: -9.81, z: 0 }, timestep: 1 / 20 });
    const world = new World(physics, new Timer(), new RobotConsole());
    const floor = this.__createCuboid(
      physics,
      { x: 0, y: -0.5, z: 0 },
      { width: 20, length: 20, height: 1 },
      1,
      'white',
      'fixed'
    );
    const ev3 = createDefaultEv3(physics, this.__sceneRegistry, ev3Config);

    world.addController(floor, ev3);

    this.__state.world = world;
    this.__state.ev3 = ev3;

    this.__hookWorld(world);
    await world.init();
    world.start();

    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Adds a fixed yellow wall to the already-initialised default world (`init_default_simulation`
   * must have been called first). The wall participates in collisions with the robot.
   * @param x X position, in metres.
   * @param y Y position, in metres (a floor-plane coordinate, not vertical).
   * @param width Wall width, in metres.
   * @param length Wall length, in metres.
   * @param height Wall height, in metres.
   * @category Scene Setup
   */
  async* add_wall(
    x: TypedValue<DataType.NUMBER>,
    y: TypedValue<DataType.NUMBER>,
    width: TypedValue<DataType.NUMBER>,
    length: TypedValue<DataType.NUMBER>,
    height: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    const world = this.__getWorldFromContext();
    const wall = this.__createCuboid(
      world.physics,
      { x: x.value, y: height.value / 2, z: y.value },
      { width: width.value, length: length.value, height: height.value },
      1,
      'yellow',
      'fixed'
    );
    world.addLiveController(wall);
    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Adds a decorative floor image to the default world. Call `init_default_simulation` first.
   * The robot cannot collide with the image or detect it with its color sensor. Use
   * `add_color_patch` for detectable floor markings.
   * @param url An image URL to texture the overlay with.
   * @param width Overlay width, in metres.
   * @param height Overlay height, in metres.
   * @param x X position, in metres.
   * @param y Y position, in metres.
   * @param rotation Rotation, in degrees.
   * @category Scene Setup
   */
  async* add_paper(
    url: TypedValue<DataType.CONST_STRING>,
    width: TypedValue<DataType.NUMBER>,
    height: TypedValue<DataType.NUMBER>,
    x: TypedValue<DataType.NUMBER>,
    y: TypedValue<DataType.NUMBER>,
    rotation: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    const world = this.__getWorldFromContext();
    const paper = new Paper(this.__sceneRegistry, {
      url: url.value,
      dimension: { width: width.value, height: height.value },
      position: { x: x.value, y: y.value },
      rotation: (rotation.value * Math.PI) / 180,
    });
    world.addLiveController(paper);
    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Adds a fixed color patch flush with the floor to the default world. Call
   * `init_default_simulation` first. The robot's `ev3_colorSensor` can detect the patch.
   * Use `add_paper` for decorative floor images that do not need to be detected.
   * @param color Any CSS color string.
   * @param x X position, in metres.
   * @param y Y position, in metres (a floor-plane coordinate, not vertical).
   * @param width Patch width, in metres.
   * @param length Patch length, in metres.
   * @category Scene Setup
   */
  async* add_color_patch(
    color: TypedValue<DataType.CONST_STRING>,
    x: TypedValue<DataType.NUMBER>,
    y: TypedValue<DataType.NUMBER>,
    width: TypedValue<DataType.NUMBER>,
    length: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    const world = this.__getWorldFromContext();
    // A hair above the floor's own top surface (floor is centered at y=-0.5 with height=1, so its
    // top face is at y=0) - thin enough to look flush, but tall enough that the sensor's downward
    // raycast hits this patch, not the floor underneath it (mirrors Paper's own y=0.001 for the
    // same reason - see Paper.ts's start()).
    const patch = this.__createCuboid(
      world.physics,
      { x: x.value, y: 0.001, z: y.value },
      { width: width.value, length: length.value, height: 0.01 },
      1,
      color.value,
      'fixed'
    );
    world.addLiveController(patch);
    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Runs Python code from the embedded editor, replacing the active robot program.
   * Runs share a cached context so variables and function definitions persist. Stop existing programs
   * first so they cannot keep driving the robot. The RPC handler logs errors, including a missing world,
   * because there is no evaluator call boundary to report them through.
   */
  private __runReplCode(code: string): void {
    const world = this.__getWorldFromContext();

    if (this.__state.replPyContext === undefined) {
      this.__state.replPyContext = createRobotPythonContext(this.__ev3Fns, () => this.__getWorldFromContext());
    }
    const pyContext = this.__state.replPyContext as ReturnType<typeof createRobotPythonContext>;

    (this.__state.replProgram as Program | undefined)?.stop();
    this.__setupProgram?.stop();

    const program = new Program(code, undefined, pyContext);
    world.addLiveController(program);
    this.__state.replProgram = program;
  }

  // [EV3]

  /**
   * Returns the default robot's left motor, connected to port A.
   * @category EV3
   */
  async* ev3_motorA(): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    return await this.evaluator.opaque_make(this.__ev3Fns.ev3_motorA(), true);
  }

  /**
   * Returns the default robot's right motor, connected to port B.
   * @category EV3
   */
  async* ev3_motorB(): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    return await this.evaluator.opaque_make(this.__ev3Fns.ev3_motorB(), true);
  }

  /**
   * Returns a placeholder for unused motor port C; movement calls on it have no effect.
   * @category EV3
   */
  async* ev3_motorC(): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    return await this.evaluator.opaque_make(this.__ev3Fns.ev3_motorC(), true);
  }

  /**
   * Returns a placeholder for unused motor port D; movement calls on it have no effect.
   * @category EV3
   */
  async* ev3_motorD(): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    return await this.evaluator.opaque_make(this.__ev3Fns.ev3_motorD(), true);
  }

  /**
   * Rotates a motor by `position` degrees relative to its current position, at `speed`.
   * @param motor A motor from `ev3_motorA`/`ev3_motorB`/`ev3_motorC`/`ev3_motorD`.
   * @param position Degrees of wheel rotation, relative to the motor's current position (e.g.
   * `1080` is 3 full turns).
   * @param speed How fast to turn - larger is faster.
   * @category EV3
   */
  async* ev3_runToRelativePosition(
    motor: TypedValue<DataType.OPAQUE>,
    position: TypedValue<DataType.NUMBER>,
    speed: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ev3Fns.ev3_runToRelativePosition(await this.__getOpaque<Motor | null>(motor), position.value, speed.value);
    return { type: DataType.VOID, value: undefined };
  }

  /** Pauses the robot's control program for `duration` milliseconds, without blocking the rest of
   * the simulation.
   * @category EV3
   */
  async* ev3_pause(duration: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ev3Fns.ev3_pause(duration.value);
    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Returns the EV3's color sensor.
   * @category EV3
   */
  async* ev3_colorSensor(): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    return await this.evaluator.opaque_make(this.__ev3Fns.ev3_colorSensor(), true);
  }

  /**
   * Returns the color sensor's red reading, from 0 to 255.
   * @param colorSensor the sensor returned by ev3_colorSensor
   * @returns the red reading, from 0 to 255
   * @category EV3
   */
  async* ev3_colorSensorRed(colorSensor: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    return { type: DataType.NUMBER, value: this.__ev3Fns.ev3_colorSensorRed(await this.__getOpaque<ColorSensor>(colorSensor)) };
  }

  /**
   * Returns the color sensor's green reading, from 0 to 255.
   * @param colorSensor the sensor returned by ev3_colorSensor
   * @returns the green reading, from 0 to 255
   * @category EV3
   */
  async* ev3_colorSensorGreen(colorSensor: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    return { type: DataType.NUMBER, value: this.__ev3Fns.ev3_colorSensorGreen(await this.__getOpaque<ColorSensor>(colorSensor)) };
  }

  /**
   * Returns the color sensor's blue reading, from 0 to 255.
   * @param colorSensor the sensor returned by ev3_colorSensor
   * @returns the blue reading, from 0 to 255
   * @category EV3
   */
  async* ev3_colorSensorBlue(colorSensor: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    return { type: DataType.NUMBER, value: this.__ev3Fns.ev3_colorSensorBlue(await this.__getOpaque<ColorSensor>(colorSensor)) };
  }

  /**
   * Returns the EV3's ultrasonic distance sensor.
   * @category EV3
   */
  async* ev3_ultrasonicSensor(): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    return await this.evaluator.opaque_make(this.__ev3Fns.ev3_ultrasonicSensor(), true);
  }

  /**
   * Returns the ultrasonic sensor's distance reading, in centimeters.
   * @param sensor the sensor returned by ev3_ultrasonicSensor
   * @returns the distance in centimeters
   * @category EV3
   */
  async* ev3_ultrasonicSensorDistance(sensor: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    return { type: DataType.NUMBER, value: this.__ev3Fns.ev3_ultrasonicSensorDistance(await this.__getOpaque<UltrasonicSensor>(sensor)) };
  }
}

attachModuleMethod(RobotSimulationModulePlugin, 'createCustomPhysics', [DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'createPhysics', [], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'createTimer', [], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'createRobotConsole', [], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'createWorld', [DataType.OPAQUE, DataType.OPAQUE, DataType.OPAQUE], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'createCuboid', [
  DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER,
  DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER,
  DataType.CONST_STRING, DataType.CONST_STRING,
], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'createFloor', [DataType.OPAQUE], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'createWall', [DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'createPaper', [DataType.CONST_STRING, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'createEv3', [DataType.OPAQUE], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'createPythonCSE', [DataType.CONST_STRING], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'addControllerToWorld', [DataType.OPAQUE, DataType.OPAQUE], DataType.VOID);
attachModuleMethod(RobotSimulationModulePlugin, 'saveToContext', [DataType.CONST_STRING, DataType.OPAQUE], DataType.VOID);
attachModuleMethod(RobotSimulationModulePlugin, 'init_simulation', [DataType.CLOSURE], DataType.VOID);
attachModuleMethod(RobotSimulationModulePlugin, 'init_default_simulation', [], DataType.VOID);
attachModuleMethod(RobotSimulationModulePlugin, 'add_wall', [DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.VOID);
attachModuleMethod(RobotSimulationModulePlugin, 'add_paper', [DataType.CONST_STRING, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.VOID);
attachModuleMethod(RobotSimulationModulePlugin, 'add_color_patch', [DataType.CONST_STRING, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.VOID);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_motorA', [], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_motorB', [], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_motorC', [], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_motorD', [], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_runToRelativePosition', [DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER], DataType.VOID);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_pause', [DataType.NUMBER], DataType.VOID);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_colorSensor', [], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_colorSensorRed', [DataType.OPAQUE], DataType.NUMBER);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_colorSensorGreen', [DataType.OPAQUE], DataType.NUMBER);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_colorSensorBlue', [DataType.OPAQUE], DataType.NUMBER);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_ultrasonicSensor', [], DataType.OPAQUE);
attachModuleMethod(RobotSimulationModulePlugin, 'ev3_ultrasonicSensorDistance', [DataType.OPAQUE], DataType.NUMBER);
