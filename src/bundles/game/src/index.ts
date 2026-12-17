/**
 * The `game` module programs objects in a Source Academy game room.
 * Use it in a room that supports room scripts.
 *
 * ### Room functions
 *
 * Define top-level functions named `preload`, `create` or `update`, each taking no arguments.
 * The room detects these names and calls the functions automatically.
 * Use `preload` to load assets, `create` to make and display objects, and `update` for repeated updates.
 *
 * ### Create and display an object
 *
 * Creating an object does not display it. Pass it to {@link !add} when it should appear.
 * Keep the returned object value to move it, change its appearance or remove it later.
 *
 * ```js
 * import { create_rect, add, set_position } from 'game';
 *
 * function create() {
 *   const box = create_rect(100, 100, 80, 40, 0xff0000, 1);
 *   add(box);
 *   set_position(box, 160, 100);
 * }
 * ```
 *
 * In a room using Python, the same example is:
 *
 * ```py
 * from game import create_rect, add, set_position
 *
 * def create():
 *     box = create_rect(100, 100, 80, 40, 16711680, 1)
 *     add(box)
 *     set_position(box, 160, 100)
 * ```
 *
 * Run these examples through **Go to My Room** in the game. The room uses the first saved answer
 * from the **Create My Room** assessment (`MYROOM`). The ordinary playground does not provide
 * the game room required by this module.
 *
 * The same create-then-add pattern applies to images, text, ellipses, containers and awards.
 * Use {@link !destroy_obj} to remove an object.
 * Use the object's module functions rather than trying to access properties on it directly.
 *
 * ### Images, sounds and configuration
 *
 * Load images and sounds during `preload` with {@link !load_image} and {@link !load_sound}.
 * Each asset has a string key. Use that same key when creating an image or playing a sound.
 * Load a spritesheet before creating images or animation frames from it.
 *
 * Some functions require a configuration value. Use the matching constructor, such as
 * {@link !create_text_config}, {@link !create_sound_config} or {@link !create_tween_config}.
 * For a custom configuration, {@link !create_config} takes a list of name-value pairs:
 *
 * ```js
 * import { create_config } from 'game';
 *
 * const text_style = create_config(list(
 *   pair('fontSize', '24px'),
 *   pair('color', '#ffffff')
 * ));
 * ```
 *
 * Check the receiving function's parameter description for the configuration it expects.
 * Tween delays and durations use milliseconds; sound delays and seek positions use seconds.
 *
 * ### Input and layout
 *
 * {@link !add_listener} and {@link !add_keyboard_listener} take functions with no arguments.
 * Keep the listener value if you want to pass it to {@link !remove_listener}.
 * Make an object interactive with {@link !set_interactive} before expecting pointer events.
 *
 * Screen width and height are available in game coordinates and in displayed pixels.
 * Choose the matching `get_screen_*` function for the measurement you need.
 * Rotation uses radians. Alpha values run from 0 for invisible to 1 for fully visible.
 *
 * @module game
 * @author Source Academy
 */

import { EvaluatorRuntimeError } from '@sourceacademy/conductor/common';
import type { IChannel, IConduit } from '@sourceacademy/conductor/conduit';
import { BaseModulePlugin } from '@sourceacademy/conductor/module';
import type { IInterfacableEvaluator } from '@sourceacademy/conductor/runner';
import { DataType, type TypedValue } from '@sourceacademy/conductor/types';
import { attachModuleMethod } from '@sourceacademy/modules-lib/conductor/methods';

import {
  GAME_CHANNEL_ID,
  type ConfigValue,
  type GameChannelMessage,
  type GameCommand,
  type GameInitMessage,
  type GameObjectId,
  type GameObjectKind,
  type ObjectConfig,
  type RoomScriptName
} from './protocol';

type GameObjectHandle = { kind: 'game_object', id: GameObjectId, objectKind: GameObjectKind };
type ListenerHandle = { kind: 'listener', listenerId: number };
type ConfigHandle = { kind: 'config', value: ObjectConfig };

type Num = TypedValue<DataType.NUMBER>;
type Str = TypedValue<DataType.CONST_STRING>;
type Bool = TypedValue<DataType.BOOLEAN>;
type Opaque = TypedValue<DataType.OPAQUE>;
type Closure = TypedValue<DataType.CLOSURE>;
type Gen<T extends DataType> = AsyncGenerator<void, TypedValue<T>, undefined>;

function voidValue(): TypedValue<DataType.VOID> {
  return { type: DataType.VOID, value: undefined };
}

export default class GameModulePlugin extends BaseModulePlugin {
  id = 'game';
  static override channelAttach = [GAME_CHANNEL_ID];
  override exportedNames = [
    'add',
    'add_keyboard_listener',
    'add_listener',
    'add_to_container',
    'add_tween',
    'create_anim',
    'create_anim_config',
    'create_anim_frame_config',
    'create_anim_spritesheet_frame_configs',
    'create_award',
    'create_config',
    'create_container',
    'create_ellipse',
    'create_image',
    'create_interactive_config',
    'create_rect',
    'create_sound_config',
    'create_spritesheet_config',
    'create_text',
    'create_text_config',
    'create_tween_config',
    'destroy_obj',
    'get_screen_display_height',
    'get_screen_display_width',
    'get_screen_height',
    'get_screen_width',
    'load_image',
    'load_sound',
    'load_spritesheet',
    'play_anim_on_image',
    'play_sound',
    'prepend_remote_url',
    'register_room_script',
    'remove_listener',
    'set_alpha',
    'set_display_size',
    'set_flip',
    'set_interactive',
    'set_origin',
    'set_position',
    'set_rotation',
    'set_scale'
  ] as const;

  private readonly __channel: IChannel<GameChannelMessage>;
  private readonly __init: Promise<GameInitMessage>;
  private readonly __queue: GameCommand[] = [];
  private readonly __images = new Set<string>();
  private readonly __sounds = new Set<string>();
  private readonly __spritesheets = new Set<string>();
  private readonly __scripts = new Map<RoomScriptName, TypedValue<DataType.CLOSURE>>();
  private readonly __listeners = new Map<number, TypedValue<DataType.CLOSURE>>();
  private __nextObjectId = 0;
  private __nextListenerId = 0;

  constructor(conduit: IConduit, [channel]: IChannel<any>[], evaluator: IInterfacableEvaluator) {
    if (!channel) {
      throw new EvaluatorRuntimeError('The game channel is required but was not provided.');
    }

    super(conduit, [channel], evaluator);
    this.__channel = channel as IChannel<GameChannelMessage>;

    let resolveInit!: (message: GameInitMessage) => void;
    this.__init = new Promise(resolve => {
      resolveInit = resolve;
    });

    this.__channel.subscribe(message => {
      switch (message.type) {
        case 'init':
          resolveInit(message);
          break;
        case 'flush':
          this.__flush();
          break;
        case 'event':
          void this.__runClosure(this.__listeners.get(message.listenerId));
          break;
        case 'call':
          void this.__runClosure(this.__scripts.get(message.name));
          break;
        case 'commands':
        case 'error':
        case 'ready':
          break;
      }
    });
    this.__channel.send({ type: 'ready' });
  }

  private __emit(command: GameCommand) {
    this.__queue.push(command);
  }

  private __flush() {
    const commands = this.__queue.splice(0);
    this.__channel.send({ type: 'commands', commands });
  }

  private async __runClosure(callback: TypedValue<DataType.CLOSURE> | undefined) {
    if (callback === undefined) {
      this.__flush();
      return;
    }

    const call = this.evaluator.closure_call_unchecked(
      callback as TypedValue<DataType.CLOSURE, DataType.VOID>,
      []
    );
    try {
      // Driven to completion by hand: nothing here steps through the student's code.
      while (!(await call.next()).done) { /* empty */ }
    } catch (error) {
      this.__channel.send({ type: 'error', message: error instanceof Error ? error.message : String(error) });
    } finally {
      this.__flush();
    }
  }

  private async __pairParts(pair: TypedValue<DataType>) {
    if (pair.type === DataType.ARRAY) {
      const array = pair;
      return [await this.evaluator.array_get(array, 0), await this.evaluator.array_get(array, 1)] as const;
    }
    const p = pair as TypedValue<DataType.PAIR>;
    return [await this.evaluator.pair_head(p), await this.evaluator.pair_tail(p)] as const;
  }

  private async __getObject(obj: TypedValue<DataType.OPAQUE>, funcName: string, kinds?: GameObjectKind[]) {
    const value = await this.evaluator.opaque_get(obj) as Partial<GameObjectHandle> | undefined;
    if (value?.kind !== 'game_object') {
      throw new EvaluatorRuntimeError(`${funcName}: expected a game object.`);
    }
    if (kinds !== undefined && !kinds.includes(value.objectKind!)) {
      throw new EvaluatorRuntimeError(`${funcName}: expected a game object of type ${kinds.join(' or ')}.`);
    }
    return value as GameObjectHandle;
  }

  private async __makeConfig(value: ObjectConfig) {
    const handle: ConfigHandle = { kind: 'config', value };
    return this.evaluator.opaque_make(handle, true);
  }

  private async __getConfig(config: TypedValue<DataType.OPAQUE>, funcName: string) {
    const value = await this.evaluator.opaque_get(config) as Partial<ConfigHandle> | undefined;
    if (value?.kind !== 'config') {
      throw new EvaluatorRuntimeError(`${funcName}: expected a config.`);
    }
    return value.value!;
  }

  private async __toConfigValue(value: TypedValue<DataType>, funcName: string): Promise<ConfigValue> {
    switch (value.type) {
      case DataType.NUMBER:
      case DataType.BOOLEAN:
      case DataType.CONST_STRING:
        return value.value;
      case DataType.VOID:
      case DataType.EMPTY_LIST:
        return null;
      case DataType.CLOSURE: {
        const listenerId = this.__nextListenerId++;
        this.__listeners.set(listenerId, value);
        return { $callback: listenerId };
      }
      case DataType.OPAQUE:
        return this.__getConfig(value, funcName);
      case DataType.PAIR:
      case DataType.ARRAY:
      case DataType.INTEGER:
      default:
        throw new EvaluatorRuntimeError(`${funcName}: a config cannot contain a value of this type.`);
    }
  }

  private async __listToArray(list: TypedValue<DataType>, funcName: string) {
    const elements: TypedValue<DataType>[] = [];
    let current = list;
    while (current.type !== DataType.EMPTY_LIST) {
      if (current.type === DataType.PAIR) {
        const pair = current as TypedValue<DataType.PAIR>;
        elements.push(await this.evaluator.pair_head(pair));
        current = await this.evaluator.pair_tail(pair);
      } else if (current.type === DataType.ARRAY) {
        // A proper list from Source or py-slang is one flat array, not a chain of pairs.
        const array = current;
        const length = await this.evaluator.array_length(array);
        for (let i = 0; i < length; i++) {
          elements.push(await this.evaluator.array_get(array, i));
        }
        break;
      } else {
        throw new EvaluatorRuntimeError(`${funcName}: expected a list.`);
      }
    }
    return elements;
  }

  private async __makeObject(objectKind: GameObjectKind) {
    const handle: GameObjectHandle = { kind: 'game_object', id: this.__nextObjectId++, objectKind };
    return [handle, await this.evaluator.opaque_make(handle, true)] as const;
  }

  private async __makeListener(callback: TypedValue<DataType.CLOSURE>) {
    const handle: ListenerHandle = { kind: 'listener', listenerId: this.__nextListenerId++ };
    this.__listeners.set(handle.listenerId, callback);
    return [handle, await this.evaluator.opaque_make(handle, true)] as const;
  }

  /**
   * Registers one of the functions that the game calls: `preload`, `create` or `update`.
   * @param name the name of the function
   * @param callback the function
   */
  async* register_room_script(
    name: TypedValue<DataType.CONST_STRING>,
    callback: TypedValue<DataType.CLOSURE>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    const scriptName = name.value as RoomScriptName;
    if (scriptName !== 'preload' && scriptName !== 'create' && scriptName !== 'update') {
      throw new EvaluatorRuntimeError(`register_room_script: unknown function ${name.value}.`);
    }
    this.__scripts.set(scriptName, callback);
    return voidValue();
  }

  /**
   * Gets the width of the game screen, in game coordinates.
   * @returns the screen width
   */
  async* get_screen_width(): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    return { type: DataType.NUMBER, value: (await this.__init).screenSize.x };
  }

  /**
   * Gets the height of the game screen, in game coordinates.
   * @returns the screen height
   */
  async* get_screen_height(): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    return { type: DataType.NUMBER, value: (await this.__init).screenSize.y };
  }

  /**
   * Gets the width of the game screen as it is displayed, in pixels.
   * @returns the displayed screen width
   */
  async* get_screen_display_width(): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    return { type: DataType.NUMBER, value: (await this.__init).screenDisplaySize.x };
  }

  /**
   * Gets the height of the game screen as it is displayed, in pixels.
   * @returns the displayed screen height
   */
  async* get_screen_display_height(): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    return { type: DataType.NUMBER, value: (await this.__init).screenDisplaySize.y };
  }

  /**
   * Prepends the given asset key with the remote asset path.
   * @param asset_key the key of the asset
   * @returns the prepended path
   */
  async* prepend_remote_url(asset_key: TypedValue<DataType.CONST_STRING>): AsyncGenerator<void, TypedValue<DataType.CONST_STRING>, undefined> {
    const { remotePathPrefix } = await this.__init;
    const key = asset_key.value.startsWith('/') ? asset_key.value.slice(1) : asset_key.value;
    return { type: DataType.CONST_STRING, value: remotePathPrefix + key };
  }

  /**
   * Loads the image at the given url, so that it can be used as an asset under the given key.
   * Call it in `preload()`.
   * @param key the asset key
   * @param url the url of the image
   */
  async* load_image(key: TypedValue<DataType.CONST_STRING>, url: TypedValue<DataType.CONST_STRING>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__images.add(key.value);
    this.__emit({ type: 'load_image', key: key.value, url: url.value });
    return voidValue();
  }

  /**
   * Loads the sound at the given url, so that it can be used as an asset under the given key.
   * Call it in `preload()`.
   * @param key the asset key
   * @param url the url of the sound
   */
  async* load_sound(key: TypedValue<DataType.CONST_STRING>, url: TypedValue<DataType.CONST_STRING>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__sounds.add(key.value);
    this.__emit({ type: 'load_sound', key: key.value, url: url.value });
    return voidValue();
  }

  /**
   * Plays the sound with the given asset key.
   * @param key the asset key of the sound
   * @param config a sound config from `create_sound_config` or `create_config`
   */
  async* play_sound(key: TypedValue<DataType.CONST_STRING>, config: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    if (!this.__sounds.has(key.value)) {
      throw new EvaluatorRuntimeError(`play_sound: ${key.value} is not associated with any sound`);
    }
    this.__emit({ type: 'play_sound', key: key.value, config: await this.__getConfig(config, 'play_sound') });
    return voidValue();
  }

  /**
   * Creates an image object. The object appears only once it has been added with `add`.
   * @param x the x position
   * @param y the y position
   * @param asset_key the asset key of a loaded image
   * @returns the image object
   */
  async* create_image(x: TypedValue<DataType.NUMBER>, y: TypedValue<DataType.NUMBER>, asset_key: TypedValue<DataType.CONST_STRING>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    if (!this.__images.has(asset_key.value) && !this.__spritesheets.has(asset_key.value)) {
      throw new EvaluatorRuntimeError(`create_image: ${asset_key.value} is not associated with any image`);
    }
    const [handle, value] = await this.__makeObject('image');
    this.__emit({ type: 'create_image', id: handle.id, x: x.value, y: y.value, assetKey: asset_key.value });
    return value;
  }

  /**
   * Creates a text object. The object appears only once it has been added with `add`.
   * @param x the x position
   * @param y the y position
   * @param text the text
   * @param config a text config from `create_text_config` or `create_config`
   * @returns the text object
   */
  async* create_text(x: TypedValue<DataType.NUMBER>, y: TypedValue<DataType.NUMBER>, text: TypedValue<DataType.CONST_STRING>, config: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const [handle, value] = await this.__makeObject('text');
    this.__emit({ type: 'create_text', id: handle.id, x: x.value, y: y.value, text: text.value, config: await this.__getConfig(config, 'create_text') });
    return value;
  }

  /**
   * Adds the object to the scene. Only objects that have been added are displayed.
   * @param obj the game object
   * @returns the same object
   */
  async* add(obj: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const { id } = await this.__getObject(obj, 'add');
    this.__emit({ type: 'add', id });
    return obj;
  }

  /**
   * Destroys the object.
   * @param obj the game object
   */
  async* destroy_obj(obj: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    const { id } = await this.__getObject(obj, 'destroy_obj');
    this.__emit({ type: 'destroy', id });
    return voidValue();
  }

  /**
   * Sets the position of the object.
   * @param obj the game object
   * @param x the x position
   * @param y the y position
   * @returns the same object
   */
  async* set_position(obj: TypedValue<DataType.OPAQUE>, x: TypedValue<DataType.NUMBER>, y: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const { id } = await this.__getObject(obj, 'set_position');
    this.__emit({ type: 'set_position', id, x: x.value, y: y.value });
    return obj;
  }

  /**
   * Sets the opacity of the object.
   * @param obj the game object
   * @param alpha the opacity, from 0 (invisible) to 1 (opaque)
   * @returns the same object
   */
  async* set_alpha(obj: TypedValue<DataType.OPAQUE>, alpha: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const { id } = await this.__getObject(obj, 'set_alpha');
    this.__emit({ type: 'set_alpha', id, alpha: alpha.value });
    return obj;
  }

  /**
   * Loads the spritesheet at the given url, so that it can be used as an image and in animations.
   * Call it in `preload()`.
   * @param key the asset key
   * @param url the url of the spritesheet
   * @param spritesheet_config a config from `create_spritesheet_config`
   */
  async* load_spritesheet(key: Str, url: Str, spritesheet_config: Opaque): Gen<DataType.VOID> {
    this.__spritesheets.add(key.value);
    this.__emit({ type: 'load_spritesheet', key: key.value, url: url.value, config: await this.__getConfig(spritesheet_config, 'load_spritesheet') });
    return voidValue();
  }

  /**
   * Creates a config from a list of pairs, each of a name and a value.
   * @param lst the list of pairs
   * @returns the config
   */
  async* create_config(lst: TypedValue<DataType.LIST>): Gen<DataType.OPAQUE> {
    const config: ObjectConfig = {};
    for (const element of await this.__listToArray(lst, 'create_config')) {
      if (element.type !== DataType.PAIR && element.type !== DataType.ARRAY) {
        throw new EvaluatorRuntimeError('create_config: config element is not a pair!');
      }
      const [name, value] = await this.__pairParts(element);
      if (name.type !== DataType.CONST_STRING) {
        throw new EvaluatorRuntimeError('create_config: the name of a config element must be a string.');
      }
      config[name.value] = await this.__toConfigValue(value, 'create_config');
    }
    return this.__makeConfig(config);
  }

  /**
   * Creates a text config.
   * @param font_family the font family, for example `"Courier"`
   * @param font_size the font size, for example `"16px"`
   * @param color the color, for example `"#fff"`
   * @param stroke the stroke color
   * @param stroke_thickness the stroke thickness
   * @param align the alignment: `"left"`, `"center"` or `"right"`
   * @returns the config
   */
  async* create_text_config(font_family: Str, font_size: Str, color: Str, stroke: Str, stroke_thickness: Num, align: Str): Gen<DataType.OPAQUE> {
    return this.__makeConfig({
      fontFamily: font_family.value,
      fontSize: font_size.value,
      color: color.value,
      stroke: stroke.value,
      strokeThickness: stroke_thickness.value,
      align: align.value
    });
  }

  /**
   * Creates an interactive config.
   * @param draggable whether the object can be dragged
   * @param use_hand_cursor whether the cursor becomes a hand over the object
   * @param pixel_perfect whether only the visible pixels react
   * @param alpha_tolerance the alpha value above which a pixel counts as visible
   * @returns the config
   */
  async* create_interactive_config(draggable: Bool, use_hand_cursor: Bool, pixel_perfect: Bool, alpha_tolerance: Num): Gen<DataType.OPAQUE> {
    return this.__makeConfig({
      draggable: draggable.value,
      useHandCursor: use_hand_cursor.value,
      pixelPerfect: pixel_perfect.value,
      alphaTolerance: alpha_tolerance.value
    });
  }

  /**
   * Creates a sound config.
   * @param mute whether the sound is muted
   * @param volume the volume
   * @param rate the playback rate
   * @param detune the detune, in cents
   * @param seek the start position, in seconds
   * @param loop whether the sound repeats
   * @param delay the delay before the sound starts, in seconds
   * @returns the config
   */
  async* create_sound_config(mute: Bool, volume: Num, rate: Num, detune: Num, seek: Num, loop: Bool, delay: Num): Gen<DataType.OPAQUE> {
    return this.__makeConfig({
      mute: mute.value,
      volume: volume.value,
      rate: rate.value,
      detune: detune.value,
      seek: seek.value,
      loop: loop.value,
      delay: delay.value
    });
  }

  /**
   * Creates a tween config, which changes one property of an object over time.
   * @param target_prop the property to change, for example `"x"`
   * @param target_value the number to change it to
   * @param delay the delay before the tween starts, in milliseconds
   * @param duration the duration, in milliseconds
   * @param ease the name of the easing, for example `"Power0"`
   * @param on_complete the function to call, with no arguments, when the tween is complete
   * @param yoyo whether the tween goes back after it is complete
   * @param loop how many times the tween repeats
   * @param loop_delay the delay before each repeat, in milliseconds
   * @param on_loop the function to call, with no arguments, on each repeat
   * @returns the config
   */
  async* create_tween_config(target_prop: Str, target_value: Num, delay: Num, duration: Num, ease: Str, on_complete: Closure, yoyo: Bool, loop: Num, loop_delay: Num, on_loop: Closure): Gen<DataType.OPAQUE> {
    return this.__makeConfig({
      [target_prop.value]: await this.__toConfigValue(target_value, 'create_tween_config'),
      delay: delay.value,
      duration: duration.value,
      ease: await this.__toConfigValue(ease, 'create_tween_config'),
      onComplete: await this.__toConfigValue(on_complete, 'create_tween_config'),
      yoyo: yoyo.value,
      loop: loop.value,
      loopDelay: loop_delay.value,
      onLoop: await this.__toConfigValue(on_loop, 'create_tween_config')
    });
  }

  /**
   * Creates an animation config.
   * @param anims_key the key of the animation
   * @param anim_frames a list of frames: the result of `create_anim_spritesheet_frame_configs` and frame configs from `create_anim_frame_config`
   * @param frame_rate the frames per second
   * @param duration the duration in milliseconds, or 0 to use the frame rate
   * @param repeat how many times the animation repeats; -1 repeats it forever
   * @param yoyo whether the animation goes back after it is complete
   * @param show_on_start whether the object is shown when the animation starts
   * @param hide_on_complete whether the object is hidden when the animation is complete
   * @returns the config
   */
  async* create_anim_config(anims_key: Str, anim_frames: TypedValue<DataType.LIST>, frame_rate: Num, duration: Num, repeat: Num, yoyo: Bool, show_on_start: Bool, hide_on_complete: Bool): Gen<DataType.OPAQUE> {
    const frames = await Promise.all(
      (await this.__listToArray(anim_frames, 'create_anim_config')).map(async frame => {
        if (frame.type !== DataType.OPAQUE) {
          throw new EvaluatorRuntimeError('create_anim_config: the frames must be frame configs.');
        }
        return this.__getConfig(frame, 'create_anim_config');
      })
    );
    return this.__makeConfig({
      key: anims_key.value,
      frames,
      frameRate: frame_rate.value,
      duration: duration.value > 0 ? duration.value : null,
      repeat: repeat.value,
      yoyo: yoyo.value,
      showOnStart: show_on_start.value,
      hideOnComplete: hide_on_complete.value
    });
  }

  /**
   * Creates the config of one animation frame.
   * @param key the asset key of the frame
   * @param duration the duration of the frame in milliseconds
   * @param visible whether the object is visible during the frame
   * @returns the config
   */
  async* create_anim_frame_config(key: Str, duration: Num, visible: Bool): Gen<DataType.OPAQUE> {
    return this.__makeConfig({ key: key.value, duration: duration.value, visible: visible.value });
  }

  /**
   * Creates the frame configs of all frames of a loaded spritesheet, for `create_anim_config`.
   * @param key the asset key of the spritesheet
   * @returns a list of frame configs
   */
  async* create_anim_spritesheet_frame_configs(key: Str): Gen<DataType.LIST> {
    if (!this.__spritesheets.has(key.value)) {
      throw new EvaluatorRuntimeError(`create_anim_spritesheet_frame_configs: ${key.value} is not associated with any spritesheet`);
    }
    // The host turns this one element into the frames of the spritesheet.
    const marker = await this.__makeConfig({ $spritesheetFrames: key.value });
    return this.evaluator.pair_make(marker, { type: DataType.EMPTY_LIST, value: null });
  }

  /**
   * Creates a spritesheet config.
   * @param frame_width the width of a frame
   * @param frame_height the height of a frame
   * @param start_frame the first frame
   * @param margin the margin around the frames
   * @param spacing the spacing between the frames
   * @returns the config
   */
  async* create_spritesheet_config(frame_width: Num, frame_height: Num, start_frame: Num, margin: Num, spacing: Num): Gen<DataType.OPAQUE> {
    return this.__makeConfig({
      frameWidth: frame_width.value,
      frameHeight: frame_height.value,
      startFrame: start_frame.value,
      margin: margin.value,
      spacing: spacing.value
    });
  }

  /**
   * Creates an animation from an animation config. It can then be played with `play_anim_on_image`.
   * @param anim_config a config from `create_anim_config`
   * @returns true; whether the game accepted the animation is reported as an error
   */
  async* create_anim(anim_config: Opaque): Gen<DataType.BOOLEAN> {
    this.__emit({ type: 'create_anim', config: await this.__getConfig(anim_config, 'create_anim') });
    return { type: DataType.BOOLEAN, value: true };
  }

  /**
   * Plays an animation on an image.
   * @param image the image object
   * @param anims_key the key of an animation created with `create_anim`
   * @returns the image
   */
  async* play_anim_on_image(image: Opaque, anims_key: Str): Gen<DataType.OPAQUE> {
    const { id } = await this.__getObject(image, 'play_anim_on_image', ['image']);
    this.__emit({ type: 'play_anim', id, key: anims_key.value });
    return image;
  }

  /**
   * Creates an award object, which shows the verified award with the given key. The object
   * appears only once it has been added with `add`.
   * @param x the x position
   * @param y the y position
   * @param award_key the key of the award
   * @returns the award object
   */
  async* create_award(x: Num, y: Num, award_key: Str): Gen<DataType.OPAQUE> {
    const [handle, value] = await this.__makeObject('award');
    this.__emit({ type: 'create_award', id: handle.id, x: x.value, y: y.value, awardKey: award_key.value });
    return value;
  }

  /**
   * Creates a rectangle object. The object appears only once it has been added with `add`.
   * @param x the x position
   * @param y the y position
   * @param width the width
   * @param height the height
   * @param fill the fill color, for example `0xff0000`
   * @param alpha the opacity, from 0 to 1
   * @returns the rectangle object
   */
  async* create_rect(x: Num, y: Num, width: Num, height: Num, fill: Num, alpha: Num): Gen<DataType.OPAQUE> {
    const [handle, value] = await this.__makeObject('rect');
    this.__emit({ type: 'create_rect', id: handle.id, x: x.value, y: y.value, width: width.value, height: height.value, fill: fill.value, alpha: alpha.value });
    return value;
  }

  /**
   * Creates an ellipse object. The object appears only once it has been added with `add`.
   * @param x the x position
   * @param y the y position
   * @param width the width
   * @param height the height
   * @param fill the fill color, for example `0xff0000`
   * @param alpha the opacity, from 0 to 1
   * @returns the ellipse object
   */
  async* create_ellipse(x: Num, y: Num, width: Num, height: Num, fill: Num, alpha: Num): Gen<DataType.OPAQUE> {
    const [handle, value] = await this.__makeObject('ellipse');
    this.__emit({ type: 'create_ellipse', id: handle.id, x: x.value, y: y.value, width: width.value, height: height.value, fill: fill.value, alpha: alpha.value });
    return value;
  }

  /**
   * Creates a container, which holds other objects and moves them together. The container
   * appears only once it has been added with `add`.
   * @param x the x position
   * @param y the y position
   * @returns the container object
   */
  async* create_container(x: Num, y: Num): Gen<DataType.OPAQUE> {
    const [handle, value] = await this.__makeObject('container');
    this.__emit({ type: 'create_container', id: handle.id, x: x.value, y: y.value });
    return value;
  }

  /**
   * Adds an object to a container.
   * @param container the container object
   * @param obj the object to add
   * @returns the container
   */
  async* add_to_container(container: Opaque, obj: Opaque): Gen<DataType.OPAQUE> {
    const parent = await this.__getObject(container, 'add_to_container', ['container']);
    const child = await this.__getObject(obj, 'add_to_container');
    this.__emit({ type: 'add_to_container', container: parent.id, id: child.id });
    return container;
  }

  /**
   * Sets the displayed size of the object.
   * @param obj the game object
   * @param x the width
   * @param y the height
   * @returns the same object
   */
  async* set_display_size(obj: Opaque, x: Num, y: Num): Gen<DataType.OPAQUE> {
    const { id } = await this.__getObject(obj, 'set_display_size');
    this.__emit({ type: 'set_display_size', id, x: x.value, y: y.value });
    return obj;
  }

  /**
   * Sets the origin of the object, as fractions of its size: `0.5, 0.5` is its center.
   * @param obj the game object
   * @param x the horizontal origin
   * @param y the vertical origin
   * @returns the same object
   */
  async* set_origin(obj: Opaque, x: Num, y: Num): Gen<DataType.OPAQUE> {
    const { id } = await this.__getObject(obj, 'set_origin');
    this.__emit({ type: 'set_origin', id, x: x.value, y: y.value });
    return obj;
  }

  /**
   * Sets the scale of the object.
   * @param obj the game object
   * @param x the horizontal scale
   * @param y the vertical scale
   * @returns the same object
   */
  async* set_scale(obj: Opaque, x: Num, y: Num): Gen<DataType.OPAQUE> {
    const { id } = await this.__getObject(obj, 'set_scale');
    this.__emit({ type: 'set_scale', id, x: x.value, y: y.value });
    return obj;
  }

  /**
   * Sets the rotation of the object.
   * @param obj the game object
   * @param rad the rotation in radians
   * @returns the same object
   */
  async* set_rotation(obj: Opaque, rad: Num): Gen<DataType.OPAQUE> {
    const { id } = await this.__getObject(obj, 'set_rotation');
    this.__emit({ type: 'set_rotation', id, rad: rad.value });
    return obj;
  }

  /**
   * Flips an image or a text object.
   * @param obj the game object
   * @param x whether to flip horizontally
   * @param y whether to flip vertically
   * @returns the same object
   */
  async* set_flip(obj: Opaque, x: Bool, y: Bool): Gen<DataType.OPAQUE> {
    const { id } = await this.__getObject(obj, 'set_flip', ['image', 'text']);
    this.__emit({ type: 'set_flip', id, x: x.value, y: y.value });
    return obj;
  }

  /**
   * Makes the object react to the pointer, so that listeners such as `"pointerdown"` work.
   * @param obj the game object
   * @param config an interactive config from `create_interactive_config`
   * @returns the same object
   */
  async* set_interactive(obj: Opaque, config: Opaque): Gen<DataType.OPAQUE> {
    const { id } = await this.__getObject(obj, 'set_interactive');
    this.__emit({ type: 'set_interactive', id, config: await this.__getConfig(config, 'set_interactive') });
    return obj;
  }

  /**
   * Starts a tween on the object.
   * @param obj the game object
   * @param config a tween config from `create_tween_config`
   * @returns the same object
   */
  async* add_tween(obj: Opaque, config: Opaque): Gen<DataType.OPAQUE> {
    const { id } = await this.__getObject(obj, 'add_tween');
    this.__emit({ type: 'add_tween', id, config: await this.__getConfig(config, 'add_tween') });
    return obj;
  }

  /**
   * Calls the function whenever the event happens on the object, for example `"pointerdown"`.
   * @param obj the game object
   * @param event the name of the event
   * @param callback the function to call, with no arguments
   * @returns a listener, to give to `remove_listener`
   */
  async* add_listener(obj: TypedValue<DataType.OPAQUE>, event: TypedValue<DataType.CONST_STRING>, callback: TypedValue<DataType.CLOSURE>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const { id } = await this.__getObject(obj, 'add_listener');
    const [handle, value] = await this.__makeListener(callback);
    this.__emit({ type: 'add_listener', listenerId: handle.listenerId, id, event: event.value });
    return value;
  }

  /**
   * Calls the function whenever the event happens on the keyboard key, for example `"down"`.
   * @param key the name of the key, for example `"SPACE"`
   * @param event the name of the event
   * @param callback the function to call, with no arguments
   * @returns a listener, to give to `remove_listener`
   */
  async* add_keyboard_listener(key: TypedValue<DataType.CONST_STRING>, event: TypedValue<DataType.CONST_STRING>, callback: TypedValue<DataType.CLOSURE>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const [handle, value] = await this.__makeListener(callback);
    this.__emit({ type: 'add_keyboard_listener', listenerId: handle.listenerId, key: key.value, event: event.value });
    return value;
  }

  /**
   * Removes a listener.
   * @param listener a listener returned by `add_listener` or `add_keyboard_listener`
   * @returns true if the listener was removed
   */
  async* remove_listener(listener: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.BOOLEAN>, undefined> {
    const value = await this.evaluator.opaque_get(listener) as Partial<ListenerHandle> | undefined;
    if (value?.kind !== 'listener') {
      throw new EvaluatorRuntimeError('remove_listener: expected a listener.');
    }
    const removed = this.__listeners.delete(value.listenerId!);
    this.__emit({ type: 'remove_listener', listenerId: value.listenerId! });
    return { type: DataType.BOOLEAN, value: removed };
  }
}

attachModuleMethod(GameModulePlugin, 'get_screen_width', [], DataType.NUMBER);
attachModuleMethod(GameModulePlugin, 'get_screen_height', [], DataType.NUMBER);
attachModuleMethod(GameModulePlugin, 'get_screen_display_width', [], DataType.NUMBER);
attachModuleMethod(GameModulePlugin, 'get_screen_display_height', [], DataType.NUMBER);
attachModuleMethod(GameModulePlugin, 'prepend_remote_url', [DataType.CONST_STRING], DataType.CONST_STRING);
attachModuleMethod(GameModulePlugin, 'load_image', [DataType.CONST_STRING, DataType.CONST_STRING], DataType.VOID);
attachModuleMethod(GameModulePlugin, 'load_sound', [DataType.CONST_STRING, DataType.CONST_STRING], DataType.VOID);
attachModuleMethod(GameModulePlugin, 'play_sound', [DataType.CONST_STRING, DataType.OPAQUE], DataType.VOID);
attachModuleMethod(GameModulePlugin, 'create_image', [DataType.NUMBER, DataType.NUMBER, DataType.CONST_STRING], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_text', [DataType.NUMBER, DataType.NUMBER, DataType.CONST_STRING, DataType.OPAQUE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'add', [DataType.OPAQUE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'destroy_obj', [DataType.OPAQUE], DataType.VOID);
attachModuleMethod(GameModulePlugin, 'set_position', [DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'set_alpha', [DataType.OPAQUE, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'add_listener', [DataType.OPAQUE, DataType.CONST_STRING, DataType.CLOSURE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'add_keyboard_listener', [DataType.CONST_STRING, DataType.CONST_STRING, DataType.CLOSURE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'load_spritesheet', [DataType.CONST_STRING, DataType.CONST_STRING, DataType.OPAQUE], DataType.VOID);
attachModuleMethod(GameModulePlugin, 'create_config', [DataType.LIST], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_text_config', [DataType.CONST_STRING, DataType.CONST_STRING, DataType.CONST_STRING, DataType.CONST_STRING, DataType.NUMBER, DataType.CONST_STRING], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_interactive_config', [DataType.BOOLEAN, DataType.BOOLEAN, DataType.BOOLEAN, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_sound_config', [DataType.BOOLEAN, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.BOOLEAN, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_tween_config', [DataType.CONST_STRING, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.CONST_STRING, DataType.CLOSURE, DataType.BOOLEAN, DataType.NUMBER, DataType.NUMBER, DataType.CLOSURE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_anim_config', [DataType.CONST_STRING, DataType.LIST, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.BOOLEAN, DataType.BOOLEAN, DataType.BOOLEAN], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_anim_frame_config', [DataType.CONST_STRING, DataType.NUMBER, DataType.BOOLEAN], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_anim_spritesheet_frame_configs', [DataType.CONST_STRING], DataType.LIST);
attachModuleMethod(GameModulePlugin, 'create_spritesheet_config', [DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_anim', [DataType.OPAQUE], DataType.BOOLEAN);
attachModuleMethod(GameModulePlugin, 'play_anim_on_image', [DataType.OPAQUE, DataType.CONST_STRING], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_award', [DataType.NUMBER, DataType.NUMBER, DataType.CONST_STRING], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_rect', [DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_ellipse', [DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_container', [DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'add_to_container', [DataType.OPAQUE, DataType.OPAQUE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'set_display_size', [DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'set_origin', [DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'set_scale', [DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'set_rotation', [DataType.OPAQUE, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'set_flip', [DataType.OPAQUE, DataType.BOOLEAN, DataType.BOOLEAN], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'set_interactive', [DataType.OPAQUE, DataType.OPAQUE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'add_tween', [DataType.OPAQUE, DataType.OPAQUE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'register_room_script', [DataType.CONST_STRING, DataType.CLOSURE], DataType.VOID);
attachModuleMethod(GameModulePlugin, 'remove_listener', [DataType.OPAQUE], DataType.BOOLEAN);
