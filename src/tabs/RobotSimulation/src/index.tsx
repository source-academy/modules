import { sceneConfig } from '@sourceacademy/bundle-robot_simulation/config';
import { DEFAULT_LOOK_AT, MeshFactory, getCamera, loadGLTF } from '@sourceacademy/bundle-robot_simulation/engine';
import {
  ROBOT_SIMULATION_CONTROL_CHANNEL_ID,
  ROBOT_SIMULATION_STATE_CHANNEL_ID,
  type EntityDescriptor,
  type RobotSimulationModuleRpc,
  type RobotSimulationTabRpc,
  type SensorSnapshot,
  type StateChannelMessage,
  type WorldStateName,
} from '@sourceacademy/bundle-robot_simulation/protocol';
import type { ITabService, Tab } from '@sourceacademy/common-tabs';
import { checkIsPluginClass, makeRpc, type IChannel, type IConduit, type IPlugin, type Remote } from '@sourceacademy/conductor/conduit';
import { createElement, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import AceEditor from 'react-ace';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import 'ace-builds/src-noconflict/mode-python';
import 'ace-builds/src-noconflict/theme-twilight';

export const ROBOT_SIMULATION_TAB_ID = 'robot_simulation';

type LogEntry = { message: string, level: 'error' | 'source', timestamp: number };

interface ViewState {
  worldState: WorldStateName;
  sensors: SensorSnapshot | undefined;
  logs: readonly LogEntry[];
  /**
   * Control-program text pushed by the module (`createPythonCSE`); `version` bumps on every push
   * so the embedded editor can tell a repeat of identical text from no update.
   */
  presetCode: { code: string, version: number } | undefined;
}

const MAX_LOGS = 200;

/**
 * Where the viewer's last camera position/orbit target is remembered across a reload or a re-run of the program (see
 * `__saveCameraView`/`__loadCameraView`). `localStorage` is per-browser, not per-program-run: it is "did the person
 * looking at this tab move the camera" state, not simulation state.
 */
const CAMERA_VIEW_STORAGE_KEY = 'robot_simulation:camera-view';

/** Keyed like {@link CAMERA_VIEW_STORAGE_KEY} - per-browser, not per-program-run, so whatever the
  student was iterating on survives a reload/re-run. See `EmbeddedReplEditor`. */
const EMBEDDED_EDITOR_CODE_STORAGE_KEY = 'robot_simulation:embedded-editor-code';
const EMBEDDED_EDITOR_PLACEHOLDER = `left = ev3_motorA()
right = ev3_motorB()
ev3_runToRelativePosition(left, 1080, 500)
ev3_runToRelativePosition(right, 1080, 500)
`;

type StoredCameraView = {
  position: [number, number, number];
  target: [number, number, number];
};

function isStoredCameraView(value: unknown): value is StoredCameraView {
  const isVec3 = (v: unknown): v is [number, number, number] => Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number' && Number.isFinite(n));
  return typeof value === 'object' && value !== null
    && isVec3((value as StoredCameraView).position) && isVec3((value as StoredCameraView).target);
}

/**
 * Host-side (browser main thread) counterpart of `RobotSimulationModulePlugin` (in the robot_simulation bundle). Owns
 * everything DOM/WebGL-touching: `THREE.WebGLRenderer`, `OrbitControls`, the canvas and the render loop, none of which
 * the module can touch (see protocol.ts and SceneRegistry's doc comment in the bundle). Like `PixNFlixTabPlugin`, it
 * implements the module's RPC interface directly, and subscribes to a dedicated state channel for the high-frequency
 * (per physics tick) entity transform stream, sent as a transferable instead of through RPC.
 *
 * Real THREE geometry is built from each `EntityDescriptor` the first time an entity is seen; after that every tick only
 * repositions and reorients it from the transform snapshot, so the module sends geometry once per entity.
 */
// eslint-disable-next-line @sourceacademy/tab-type
export default class RobotSimulationTabPlugin implements IPlugin, RobotSimulationTabRpc {
  readonly id = 'robot-simulation-web';
  static readonly channelAttach = [ROBOT_SIMULATION_CONTROL_CHANNEL_ID, ROBOT_SIMULATION_STATE_CHANNEL_ID];

  private readonly __tabService: ITabService;
  private readonly __stateChannel: IChannel<StateChannelMessage>;
  private readonly __listeners = new Set<() => void>();

  private readonly __scene = new THREE.Scene();
  private readonly __camera = getCamera({
    type: 'perspective',
    aspect: sceneConfig.width / sceneConfig.height,
    fov: 75,
    near: 0.1,
    far: 1000,
  });
  private __renderer: THREE.WebGLRenderer | undefined;
  private __controls: OrbitControls | undefined;
  private __requestId: number | undefined;

  /** One entry per entity the module has ever told us about. For a 'gltf' entity this is a
   * placeholder `Object3D` added immediately (so transform updates never have nowhere to go) -
    the actual loaded model is added as its child once `loadGLTF` resolves. */
  private readonly __entities = new Map<number, THREE.Object3D>();

  /**
   * Ids of every 'gltf'-kind entity seen so far. The EV3's chassis mesh (Mesh.ts) and wheels (Motor.ts/Wheel.ts) are the
   * only things the bundle spawns as 'gltf', so this set is "the EV3, as a set of parts". Used by {@link __focusOnEv3}.
   */
  private readonly __ev3EntityIds = new Set<number>();

  /** Calls into the module - only `$runReplCode` for now, see protocol.ts's doc comment on
    `RobotSimulationModuleRpc`. Used by the embedded mini-editor's Run button. */
  private readonly __moduleRpc: Remote<RobotSimulationModuleRpc>;

  private __keydownListener: ((e: KeyboardEvent) => void) | undefined;
  private __controlsEndListener: (() => void) | undefined;
  /**
   * Whether the default auto-focus (see `__applySnapshot`) stays suppressed for the current World: true once it has
   * fired in this run, or when a saved view exists. The saved view is re-checked in `localStorage` on every
   * `$worldStateChanged('loading')`, i.e. every Run, so a drag or F-focus made during an earlier run also suppresses
   * auto-focus on a re-run. It resets to that check, not to `false`, so a fresh run frames the new World unless the
   * viewer already set up a view.
   */
  private __suppressAutoFocus = false;

  private __state: ViewState = {
    worldState: 'unintialized',
    sensors: undefined,
    logs: [],
    presetCode: undefined,
  };

  constructor(_conduit: IConduit, [controlChannel, stateChannel]: IChannel<any>[], tabService: ITabService) {
    if (!controlChannel || !stateChannel) {
      throw new Error('Robot simulation control/state channels are required but were not provided.');
    }
    this.__tabService = tabService;
    this.__stateChannel = stateChannel as IChannel<StateChannelMessage>;

    this.__moduleRpc = makeRpc<RobotSimulationTabRpc, RobotSimulationModuleRpc>(controlChannel, this);

    const light = new THREE.PointLight(0xffffff, 1);
    light.position.set(0, 1, 0);
    this.__scene.add(light);
    this.__scene.add(new THREE.AmbientLight(0xffffff, 0.2));
    this.__scene.background = new THREE.Color(0xffffff);

    this.__stateChannel.subscribe(message => {
      if (message.kind === 'entity-spawned') {
        this.__spawnEntity(message.id, message.descriptor);
      } else if (message.kind === 'state-snapshot') {
        this.__applySnapshot(message.buffer);
      } else if (message.kind === 'editor-code') {
        this.__presetEditorCode(message.code);
      }
    });
    // A tab that mounts after the module has already spawned entities needs the backlog replayed
    // - mirrors csg/rune's `{ type: 'request' }`.
    this.__stateChannel.send({ kind: 'request-replay' });

    const subscribe = (listener: () => void) => this.__subscribe(listener);
    const getState = () => this.__state;
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const plugin = this;
    function RobotSimulationView() {
      const state = useSyncExternalStore(subscribe, getState);
      const canvasRef = useRef<HTMLCanvasElement | null>(null);

      useEffect(() => {
        if (canvasRef.current) plugin.__attachCanvas(canvasRef.current);
        return () => plugin.__detachCanvas();
      }, []);

      return createElement(RobotSimulationView_, { state, canvasRef, onRunCode: code => plugin.__runReplCode(code) });
    }

    const tab = {
      id: ROBOT_SIMULATION_TAB_ID,
      iconName: 'build',
      body: createElement(RobotSimulationView),
      label: 'Robot Simulation',
      disabled: false,
    } satisfies Tab;

    this.__tabService.registerTab(tab);
    this.__tabService.showTab(ROBOT_SIMULATION_TAB_ID);
  }

  destroy(): void {
    this.__detachCanvas();
  }

  private __subscribe(listener: () => void): () => void {
    this.__listeners.add(listener);
    return () => this.__listeners.delete(listener);
  }

  private __emit(): void {
    this.__listeners.forEach(listener => listener());
  }

  private __setState(patch: Partial<ViewState>): void {
    this.__state = { ...this.__state, ...patch };
    this.__emit();
  }

  /**
   * The module's control program overwrites whatever the embedded editor held, including text
   * it would restore from `localStorage` - so the cache is written here, not only by the editor,
   * in case the editor has not mounted yet.
   */
  private __presetEditorCode(code: string): void {
    try {
      window.localStorage.setItem(EMBEDDED_EDITOR_CODE_STORAGE_KEY, code);
    } catch {
      // Best-effort, like the editor's own saves.
    }
    this.__setState({ presetCode: { code, version: (this.__state.presetCode?.version ?? 0) + 1 } });
  }

  private __spawnEntity(id: number, descriptor: EntityDescriptor): void {
    if (this.__entities.has(id)) return;

    if (descriptor.kind === 'cuboid') {
      const mesh = MeshFactory.addCuboid({
        orientation: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        dimension: descriptor.dimension,
        color: new THREE.Color(descriptor.color),
        debug: false,
      });
      this.__scene.add(mesh);
      this.__entities.set(id, mesh);
      return;
    }

    if (descriptor.kind === 'paper') {
      const geometry = new THREE.PlaneGeometry(descriptor.width, descriptor.height);
      const texture = new THREE.TextureLoader().load(descriptor.url);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: texture }));
      this.__scene.add(mesh);
      this.__entities.set(id, mesh);
      return;
    }

    // 'gltf': add a placeholder immediately so a transform snapshot arriving before the model
    // finishes loading still has somewhere to go; the real model becomes its child once ready.
    const holder = new THREE.Object3D();
    this.__scene.add(holder);
    this.__entities.set(id, holder);
    this.__ev3EntityIds.add(id);
    loadGLTF(descriptor.url, descriptor.dimension)
      .then(data => holder.add(data.scene))
      .catch(error => console.warn('robot_simulation tab: failed to load GLTF asset:', descriptor.url, error));
  }

  private __applySnapshot(buffer: ArrayBuffer): void {
    const view = new Float32Array(buffer);
    const stride = 8;
    for (let offset = 0; offset + stride <= view.length; offset += stride) {
      const node = this.__entities.get(view[offset]);
      if (!node) continue;
      node.position.set(view[offset + 1], view[offset + 2], view[offset + 3]);
      node.quaternion.set(view[offset + 4], view[offset + 5], view[offset + 6], view[offset + 7]);
    }

    // The EV3 is created at the origin, so its spawn position is known only from its first transform snapshot. The
    // default "F-focused" view therefore happens here, not at canvas-attach time, when __focusOnEv3 would find an empty
    // bounding box and do nothing. Skipped once suppressed for this run (see `__suppressAutoFocus`).
    if (!this.__suppressAutoFocus && this.__ev3EntityIds.size > 0 && this.__controls) {
      this.__suppressAutoFocus = true;
      this.__focusOnEv3();
    }
  }

  private __attachCanvas(canvas: HTMLCanvasElement): void {
    this.__renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.__renderer.shadowMap.enabled = true;
    this.__renderer.setSize(sceneConfig.width, sceneConfig.height);
    this.__renderer.setPixelRatio(window.devicePixelRatio * 1.5);
    this.__controls = new OrbitControls(this.__camera, this.__renderer.domElement);
    // Orbiting needs a target: without this, the controls' `update()` (called every frame in __tick) would re-point the
    // camera at the world origin (their default target) on the first frame, undoing getCamera()'s "look at the EV3's
    // spawn point" default.
    this.__controls.target.copy(DEFAULT_LOOK_AT);
    this.__controls.enableDamping = true;
    this.__controls.dampingFactor = 0.1;
    this.__controls.zoomSpeed = 0.6;

    // A view the viewer set up (by dragging, zooming or F-focusing) survives a reload or re-run instead of snapping back
    // to getCamera()'s default (see `__loadCameraView`/`__saveCameraView`). It overrides the camera/target just set
    // above only if something was saved.
    this.__suppressAutoFocus = this.__loadCameraView();
    this.__controls.update();

    // "F to focus" (Unity/Blender-style) is wired to this canvas only, and fires only while it has focus: a `window`
    // keydown would steal every "f" typed elsewhere (e.g. the code editor). `tabIndex` on the canvas (set in
    // RobotSimulationView_) is what lets it receive keyboard events.
    this.__keydownListener = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        this.__focusOnEv3();
        this.__saveCameraView();
      }
    };
    canvas.addEventListener('keydown', this.__keydownListener);

    // Persist on 'end' (once per gesture), not 'change' (dozens of times a second mid-gesture), to avoid hammering
    // localStorage during a drag.
    this.__controlsEndListener = () => this.__saveCameraView();
    this.__controls.addEventListener('end', this.__controlsEndListener);

    this.__requestId = window.requestAnimationFrame(this.__tick);
  }

  private __detachCanvas(): void {
    if (this.__requestId !== undefined) {
      window.cancelAnimationFrame(this.__requestId);
      this.__requestId = undefined;
    }
    if (this.__keydownListener) {
      this.__renderer?.domElement.removeEventListener('keydown', this.__keydownListener);
      this.__keydownListener = undefined;
    }
    if (this.__controlsEndListener) {
      this.__controls?.removeEventListener('end', this.__controlsEndListener);
      this.__controlsEndListener = undefined;
    }
    this.__controls?.dispose();
    this.__controls = undefined;
    this.__renderer = undefined;
  }

  /**
   * Persists the current camera position and orbit target to `localStorage` (see {@link CAMERA_VIEW_STORAGE_KEY}).
   * Best-effort: private browsing or a full quota makes `setItem` throw, which only means the view does not stick.
   */
  private __saveCameraView(): void {
    if (!this.__controls) return;
    try {
      const view: StoredCameraView = {
        position: this.__camera.position.toArray(),
        target: this.__controls.target.toArray(),
      };
      window.localStorage.setItem(CAMERA_VIEW_STORAGE_KEY, JSON.stringify(view));
    } catch {
      // See doc comment - not fatal.
    }
  }

  /**
   * Counterpart to {@link __saveCameraView}: applies a saved view, if any, to the current camera/controls. Leaves them
   * as getCamera()'s default put them if nothing was saved or the stored value does not parse as a valid view.
   */
  private __loadCameraView(): boolean {
    if (!this.__controls) return false;
    try {
      const raw = window.localStorage.getItem(CAMERA_VIEW_STORAGE_KEY);
      if (!raw) return false;
      const parsed: unknown = JSON.parse(raw);
      if (!isStoredCameraView(parsed)) return false;
      this.__camera.position.fromArray(parsed.position);
      this.__controls.target.fromArray(parsed.target);
      return true;
    } catch {
      // Corrupt/inaccessible storage - fall back to whatever's already set (the default view).
      return false;
    }
  }

  /** Existence check only, no camera mutation: unlike `__loadCameraView`, safe before `__controls` exists. */
  private __hasSavedCameraView(): boolean {
    try {
      const raw = window.localStorage.getItem(CAMERA_VIEW_STORAGE_KEY);
      return raw !== null && isStoredCameraView(JSON.parse(raw));
    } catch {
      return false;
    }
  }

  /**
   * "F to focus selected" (Unity/Blender-style), hardcoded to the EV3 (see `__ev3EntityIds`). Recenters
   * `OrbitControls.target` on the EV3's live position and pulls the camera to a distance from its on-screen bounding
   * box, keeping the orbit angle the viewer already set up.
   */
  private __focusOnEv3(): void {
    if (this.__ev3EntityIds.size === 0 || !this.__controls) return;

    const box = new THREE.Box3();
    let any = false;
    for (const id of this.__ev3EntityIds) {
      const node = this.__entities.get(id);
      if (!node) continue;
      box.expandByObject(node);
      any = true;
    }
    if (!any || box.isEmpty()) return;

    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 0.05);
    // ~2.2x the bounding radius keeps the whole robot in the frame with a little margin.
    const distance = radius * 2.2;

    const direction = this.__camera.position.clone().sub(this.__controls.target);
    if (direction.lengthSq() === 0) direction.set(0, 0.35, -0.4);
    direction.normalize().multiplyScalar(distance);

    this.__controls.target.copy(center);
    this.__camera.position.copy(center).add(direction);
    this.__controls.update();
  }

  private __tick = (): void => {
    this.__requestId = window.requestAnimationFrame(this.__tick);
    this.__controls?.update();
    this.__renderer?.render(this.__scene, this.__camera);
  };

  // [RobotSimulationTabRpc]

  $consoleLog(message: string, level: 'error' | 'source'): void {
    const logs = [...this.__state.logs, { message, level, timestamp: Date.now() }];
    this.__setState({ logs: logs.length > MAX_LOGS ? logs.slice(logs.length - MAX_LOGS) : logs });
  }

  $worldStateChanged(state: WorldStateName): void {
    this.__setState({ worldState: state });
    // 'loading' fires once per Run (World.init(), at the start of a fresh World), before any entity or snapshot message for
    // it: the moment to decide whether this run gets a default auto-focus without racing the snapshots that would
    // re-suppress it (see `__suppressAutoFocus` for why this re-checks localStorage).
    if (state === 'loading') {
      this.__suppressAutoFocus = this.__hasSavedCameraView();
    }
  }

  $sensorSnapshot(snapshot: SensorSnapshot): void {
    this.__setState({ sensors: snapshot });
  }

  /**
   * Called by the embedded mini-editor's Run button (see `RobotSimulationView_`): sends the student's code to the module's
   * `$runReplCode` (see protocol.ts's `RobotSimulationModuleRpc` for why the editor sits next to the 3D view).
   * Fire-and-forget: a problem running the code shows up in this tab's Robot Console (via `$consoleLog`), not as a return
   * value.
   */
  __runReplCode(code: string): void {
    this.__moduleRpc.$runReplCode(code);
  }
}
checkIsPluginClass(RobotSimulationTabPlugin);

function RobotSimulationView_({
  state,
  canvasRef,
  onRunCode,
}: {
  state: ViewState,
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  onRunCode: (code: string) => void,
}) {
  return (
    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', flex: '0 0 auto' }}>
        <div
          style={{
            width: sceneConfig.width,
            height: sceneConfig.height,
            borderRadius: 3,
            overflow: 'hidden',
            boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.2)',
          }}
        >
          <canvas ref={canvasRef} tabIndex={0} width={sceneConfig.width} height={sceneConfig.height} style={{ outline: 'none' }} />
        </div>
        <div style={{ display: 'flex', gap: '1rem', fontFamily: 'monospace', fontSize: 12, color: '#8a97a3' }}>
          <div>Drag to orbit, scroll to zoom, click the view then press F to focus the robot</div>
        </div>
        <div style={{ display: 'flex', gap: '1rem', fontFamily: 'monospace', fontSize: 12 }}>
          <div>World: {state.worldState}</div>
          {state.sensors && (
            <>
              <div>Left motor: {state.sensors.leftMotorVelocity.toFixed(2)}</div>
              <div>Right motor: {state.sensors.rightMotorVelocity.toFixed(2)}</div>
              <div>
                Color: rgb({state.sensors.colorSensor.r.toFixed(0)}, {state.sensors.colorSensor.g.toFixed(0)}, {state.sensors.colorSensor.b.toFixed(0)})
              </div>
              <div>Ultrasonic: {state.sensors.ultrasonicDistanceCm.toFixed(1)} cm</div>
            </>
          )}
        </div>
        <div
          style={{
            width: sceneConfig.width,
            height: 150,
            overflowY: 'auto',
            backgroundColor: '#1a2530',
            color: '#fff',
            fontFamily: 'monospace',
            fontSize: 12,
            padding: '0.5rem',
            borderRadius: 3,
          }}
        >
          {state.logs.map((log, index) => (

            <div key={index} style={{ color: log.level === 'error' ? '#ff6b6b' : undefined }}>
              {log.message}
            </div>
          ))}
        </div>
      </div>
      <EmbeddedReplEditor onRunCode={onRunCode} preset={state.presetCode} height={sceneConfig.height + 150 + 24 * 2 + 16} />
    </div>
  );
}

/**
 * A minimal code editor and Run button next to the 3D view, in the same tab (see protocol.ts's
 * `RobotSimulationModuleRpc` for why this exists instead of the separate `repl` tab): the frontend's side-content host
 * shows one tab at a time and does not switch away from the student's current one (`SideContentManager.showTab`'s
 * guard), so two tabs can never sit side by side. Not a copy of the `repl` tab's editor (output history, background
 * image, font size, `set_program_text`, ...): just enough to type and run code, since output has a home in this tab's
 * Robot Console.
 */
function EmbeddedReplEditor({ onRunCode, preset, height }: {
  onRunCode: (code: string) => void;
  preset: ViewState['presetCode'];
  height: number;
}) {
  const [code, setCode] = useState(() => {
    try {
      return window.localStorage.getItem(EMBEDDED_EDITOR_CODE_STORAGE_KEY) ?? EMBEDDED_EDITOR_PLACEHOLDER;
    } catch {
      return EMBEDDED_EDITOR_PLACEHOLDER;
    }
  });

  useEffect(() => {
    if (preset !== undefined) setCode(preset.code);
  }, [preset]);

  const handleChange = (value: string) => {
    setCode(value);
    try {
      window.localStorage.setItem(EMBEDDED_EDITOR_CODE_STORAGE_KEY, value);
    } catch {
      // Best-effort, as in __saveCameraView: private browsing or a full quota only means the code does not survive a reload.
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: '1 1 260px', minWidth: 260 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <button type="button" onClick={() => onRunCode(code)}>▶ Run</button>
        <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#8a97a3' }}>drives the robot straight away, no tab switch needed</span>
      </div>
      <AceEditor
        mode="python"
        theme="twilight"
        value={code}
        onChange={handleChange}
        name="robot_simulation-embedded-editor"
        width="100%"
        height={`${height}px`}
        fontSize={14}
        setOptions={{ useWorker: false, tabSize: 4 }}
      />
    </div>
  );
}
