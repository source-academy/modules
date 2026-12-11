/**
 * The module `game` lets students program the room of the Source Academy game: the functions
 * `preload()`, `create()` and `update()` that they define use the functions of this module to
 * load assets and to create, place and listen to game objects.
 *
 * The student's program does not run next to the game. It runs in a worker, so this module does
 * not touch the game itself: every function records a command, and the commands go to the game in
 * batches (see `protocol.ts`). A game object that the student holds is only a handle.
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
  type GameChannelMessage,
  type GameCommand,
  type GameInitMessage,
  type GameObjectId,
  type GameObjectKind,
  type RoomScriptName
} from './protocol';

type GameObjectHandle = { kind: 'game_object', id: GameObjectId, objectKind: GameObjectKind };
type ListenerHandle = { kind: 'listener', listenerId: number };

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
    'create_image',
    'create_text',
    'destroy_obj',
    'get_screen_display_height',
    'get_screen_display_width',
    'get_screen_height',
    'get_screen_width',
    'load_image',
    'load_sound',
    'play_sound',
    'prepend_remote_url',
    'register_room_script',
    'remove_listener',
    'set_alpha',
    'set_position'
  ] as const;

  private readonly __channel: IChannel<GameChannelMessage>;
  private readonly __init: Promise<GameInitMessage>;
  private readonly __queue: GameCommand[] = [];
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

  private async __makeObject(objectKind: GameObjectKind) {
    const handle: GameObjectHandle = { kind: 'game_object', id: this.__nextObjectId++, objectKind };
    return [handle, await this.evaluator.opaque_make(handle, true)] as const;
  }

  private async __getObject(obj: TypedValue<DataType.OPAQUE>, funcName: string) {
    const value = await this.evaluator.opaque_get(obj) as Partial<GameObjectHandle> | undefined;
    if (value?.kind !== 'game_object') {
      throw new EvaluatorRuntimeError(`${funcName}: expected a game object.`);
    }
    return value as GameObjectHandle;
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
   * Prepends the given asset key with the remote path (S3 path).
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
    this.__emit({ type: 'load_sound', key: key.value, url: url.value });
    return voidValue();
  }

  /**
   * Plays the sound with the given asset key.
   * @param key the asset key of the sound
   */
  async* play_sound(key: TypedValue<DataType.CONST_STRING>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__emit({ type: 'play_sound', key: key.value });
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
    const [handle, value] = await this.__makeObject('image');
    this.__emit({ type: 'create_image', id: handle.id, x: x.value, y: y.value, assetKey: asset_key.value });
    return value;
  }

  /**
   * Creates a text object. The object appears only once it has been added with `add`.
   * @param x the x position
   * @param y the y position
   * @param text the text
   * @returns the text object
   */
  async* create_text(x: TypedValue<DataType.NUMBER>, y: TypedValue<DataType.NUMBER>, text: TypedValue<DataType.CONST_STRING>): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const [handle, value] = await this.__makeObject('text');
    this.__emit({ type: 'create_text', id: handle.id, x: x.value, y: y.value, text: text.value });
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
   * @param key the key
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
attachModuleMethod(GameModulePlugin, 'play_sound', [DataType.CONST_STRING], DataType.VOID);
attachModuleMethod(GameModulePlugin, 'create_image', [DataType.NUMBER, DataType.NUMBER, DataType.CONST_STRING], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'create_text', [DataType.NUMBER, DataType.NUMBER, DataType.CONST_STRING], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'add', [DataType.OPAQUE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'destroy_obj', [DataType.OPAQUE], DataType.VOID);
attachModuleMethod(GameModulePlugin, 'set_position', [DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'set_alpha', [DataType.OPAQUE, DataType.NUMBER], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'add_listener', [DataType.OPAQUE, DataType.CONST_STRING, DataType.CLOSURE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'add_keyboard_listener', [DataType.CONST_STRING, DataType.CONST_STRING, DataType.CLOSURE], DataType.OPAQUE);
attachModuleMethod(GameModulePlugin, 'register_room_script', [DataType.CONST_STRING, DataType.CLOSURE], DataType.VOID);
attachModuleMethod(GameModulePlugin, 'remove_listener', [DataType.OPAQUE], DataType.BOOLEAN);
