import { DataType, type TypedValue } from '@sourceacademy/conductor/types';
import {
  TestDataHandler,
  callClosure,
  closureFromFunction,
  numberValue,
  runAsyncGenerator,
  stringValue
} from '@sourceacademy/modules-testplugin';
import { describe, expect, it, vi } from 'vitest';
import GameModulePlugin from '..';
import type { GameChannelMessage, GameCommandBatch, GameInitMessage } from '../protocol';

const init: GameInitMessage = {
  type: 'init',
  screenSize: { x: 1920, y: 1080 },
  screenDisplaySize: { x: 960, y: 540 },
  remotePathPrefix: 'https://assets.example/course1/'
};

function setup() {
  const handler = new TestDataHandler();
  const sent: GameChannelMessage[] = [];
  let receive: (message: GameChannelMessage) => void = () => {};
  const channel = {
    send: vi.fn((message: GameChannelMessage) => sent.push(message)),
    subscribe: vi.fn((subscriber: (message: GameChannelMessage) => void) => {
      receive = subscriber;
    }),
    unsubscribe: vi.fn(),
    close: vi.fn(),
    name: 'game-test-channel'
  };
  const plugin = new GameModulePlugin({} as any, [channel] as any, handler);
  const readyMessage = sent.splice(0);

  const flush = () => {
    receive({ type: 'flush' });
    return sent.at(-1) as GameCommandBatch;
  };

  return { handler, plugin, sent, readyMessage, send: (message: GameChannelMessage) => receive(message), flush };
}

const emptyList: TypedValue<DataType.LIST> = { type: DataType.EMPTY_LIST, value: null };

describe(GameModulePlugin, () => {
  it('tells the host that it has loaded, so that the host can send init', () => {
    expect(setup().readyMessage).toEqual([{ type: 'ready' }]);
  });

  it('answers screen and path queries from the init message', async () => {
    const { plugin, send } = setup();
    send(init);

    expect((await runAsyncGenerator(plugin.get_screen_width())).value).toBe(1920);
    expect((await runAsyncGenerator(plugin.get_screen_height())).value).toBe(1080);
    expect((await runAsyncGenerator(plugin.get_screen_display_width())).value).toBe(960);
    expect((await runAsyncGenerator(plugin.get_screen_display_height())).value).toBe(540);
    expect(
      (await runAsyncGenerator(plugin.prepend_remote_url(stringValue('/avatars/a.png')))).value
    ).toBe('https://assets.example/course1/avatars/a.png');
  });

  it('waits for the init message before answering', async () => {
    const { plugin, send } = setup();
    let answered = false;
    const pending = runAsyncGenerator(plugin.get_screen_width()).then(value => {
      answered = true;
      return value;
    });

    await Promise.resolve();
    expect(answered).toBe(false);

    send(init);
    expect((await pending).value).toBe(1920);
  });

  it('keeps commands until the host flushes, then sends them as one batch in order', async () => {
    const { plugin, sent, flush } = setup();

    await runAsyncGenerator(plugin.load_image(stringValue('bg'), stringValue('bg.png')));
    const image = await runAsyncGenerator(
      plugin.create_image(numberValue(10), numberValue(20), stringValue('bg'))
    );
    await runAsyncGenerator(plugin.set_position(image, numberValue(30), numberValue(40)));
    await runAsyncGenerator(plugin.set_alpha(image, numberValue(0.5)));
    await runAsyncGenerator(plugin.add(image));
    await runAsyncGenerator(plugin.load_sound(stringValue('ding'), stringValue('ding.mp3')));
    await runAsyncGenerator(plugin.play_sound(stringValue('ding'), await runAsyncGenerator(plugin.create_config(emptyList))));

    expect(sent).toHaveLength(0);

    expect(flush()).toEqual({
      type: 'commands',
      commands: [
        { type: 'load_image', key: 'bg', url: 'bg.png' },
        { type: 'create_image', id: 0, x: 10, y: 20, assetKey: 'bg' },
        { type: 'set_position', id: 0, x: 30, y: 40 },
        { type: 'set_alpha', id: 0, alpha: 0.5 },
        { type: 'add', id: 0 },
        { type: 'load_sound', key: 'ding', url: 'ding.mp3' },
        { type: 'play_sound', key: 'ding', config: {} }
      ]
    });
    expect(flush().commands).toEqual([]);
  });

  it('gives each game object its own handle', async () => {
    const { plugin, flush } = setup();

    await runAsyncGenerator(plugin.load_image(stringValue('a'), stringValue('a.png')));
    const image = await runAsyncGenerator(
      plugin.create_image(numberValue(0), numberValue(0), stringValue('a'))
    );
    const text = await runAsyncGenerator(
      plugin.create_text(numberValue(1), numberValue(2), stringValue('hello'), await runAsyncGenerator(plugin.create_config(emptyList)))
    );
    await runAsyncGenerator(plugin.destroy_obj(text));

    expect(image.value).not.toEqual(text.value);
    expect(flush().commands).toEqual([
      { type: 'load_image', key: 'a', url: 'a.png' },
      { type: 'create_image', id: 0, x: 0, y: 0, assetKey: 'a' },
      { type: 'create_text', id: 1, x: 1, y: 2, text: 'hello', config: {} },
      { type: 'destroy', id: 1 }
    ]);
  });

  it('rejects a value that is not a game object', async () => {
    const { handler, plugin } = setup();
    const notAnObject = await handler.opaque_make({ some: 'thing' });

    await expect(runAsyncGenerator(plugin.add(notAnObject))).rejects.toThrow(
      'add: expected a game object.'
    );
  });

  it('runs a listener when the host reports its event, and flushes what it did', async () => {
    const { handler, plugin, sent, send } = setup();
    await runAsyncGenerator(plugin.load_image(stringValue('a'), stringValue('a.png')));
    const image = await runAsyncGenerator(
      plugin.create_image(numberValue(0), numberValue(0), stringValue('a'))
    );
    const calls = vi.fn();
    const callback = await closureFromFunction(
      handler,
      { args: [] as const, returnType: DataType.VOID },
      async () => {
        calls();
        await runAsyncGenerator(plugin.set_alpha(image, numberValue(1)));
      }
    );

    await runAsyncGenerator(plugin.add_listener(image, stringValue('pointerdown'), callback));
    send({ type: 'flush' });
    sent.length = 0;

    send({ type: 'event', listenerId: 0 });
    await vi.waitFor(() => expect(sent).toHaveLength(1));

    expect(calls).toHaveBeenCalledTimes(1);
    expect(sent[0]).toEqual({
      type: 'commands',
      commands: [{ type: 'set_alpha', id: 0, alpha: 1 }]
    });
  });

  it('calls a registered room script when the host asks, and flushes what it did', async () => {
    const { handler, plugin, sent, send } = setup();
    const calls = vi.fn();
    const create = await closureFromFunction(
      handler,
      { args: [] as const, returnType: DataType.VOID },
      async () => {
        calls();
        await runAsyncGenerator(plugin.load_sound(stringValue('boom'), stringValue('boom.mp3')));
        await runAsyncGenerator(plugin.play_sound(stringValue('boom'), await runAsyncGenerator(plugin.create_config(emptyList))));
      }
    );
    await runAsyncGenerator(plugin.register_room_script(stringValue('create'), create));

    send({ type: 'call', name: 'create' });
    await vi.waitFor(() => expect(sent).toHaveLength(1));

    expect(calls).toHaveBeenCalledTimes(1);
    expect(sent[0]).toEqual({ type: 'commands', commands: [
      { type: 'load_sound', key: 'boom', url: 'boom.mp3' },
      { type: 'play_sound', key: 'boom', config: {} }
    ] });
  });

  it('flushes an empty batch when the called room script was not registered', async () => {
    const { sent, send } = setup();
    send({ type: 'call', name: 'update' });
    await vi.waitFor(() => expect(sent).toEqual([{ type: 'commands', commands: [] }]));
  });

  it('reports the error of a room script before the batch', async () => {
    const { handler, plugin, sent, send } = setup();
    const update = await closureFromFunction(
      handler,
      { args: [] as const, returnType: DataType.VOID },
      async () => {
        throw new Error('boom');
      }
    );
    await runAsyncGenerator(plugin.register_room_script(stringValue('update'), update));

    send({ type: 'call', name: 'update' });
    await vi.waitFor(() => expect(sent).toHaveLength(2));

    expect(sent[0]).toEqual({ type: 'error', message: 'boom' });
    expect(sent[1]).toEqual({ type: 'commands', commands: [] });
  });

  it.each([
    ['a Python error', { line: 3 }],
    ['a JavaScript error', { location: { start: { line: 3 } } }]
  ])('sends the line of %s', async (_name, position) => {
    const { handler, plugin, sent, send } = setup();
    const update = await closureFromFunction(
      handler,
      { args: [] as const, returnType: DataType.VOID },
      () => {
        throw Object.assign(new Error('boom'), position);
      }
    );
    await runAsyncGenerator(plugin.register_room_script(stringValue('update'), update));

    send({ type: 'call', name: 'update' });
    await vi.waitFor(() => expect(sent).toHaveLength(2));

    expect(sent[0]).toEqual({ type: 'error', message: 'boom', line: 3 });
  });

  it('stops running a listener once it is removed', async () => {
    const { handler, plugin, sent, send, flush } = setup();
    const calls = vi.fn();
    const callback = await closureFromFunction(
      handler,
      { args: [] as const, returnType: DataType.VOID },
      calls
    );

    const listener = await runAsyncGenerator(
      plugin.add_keyboard_listener(stringValue('SPACE'), stringValue('down'), callback)
    );
    expect((await runAsyncGenerator(plugin.remove_listener(listener))).value).toBe(true);
    expect(flush().commands).toEqual([
      { type: 'add_keyboard_listener', listenerId: 0, key: 'SPACE', event: 'down' },
      { type: 'remove_listener', listenerId: 0 }
    ]);

    sent.length = 0;
    send({ type: 'event', listenerId: 0 });
    await vi.waitFor(() => expect(sent).toEqual([{ type: 'commands', commands: [] }]));
    expect(calls).not.toHaveBeenCalled();
  });

  it('exports every method as a closure that stays bound to the plugin', async () => {
    const { handler, plugin, flush } = setup();
    await plugin.initialise();

    expect(plugin.exports.map(each => each.symbol).sort()).toEqual([...plugin.exportedNames].sort());

    const loadImage = plugin.exports.find(each => each.symbol === 'load_image')!;
    await callClosure(handler, loadImage.value as TypedValue<DataType.CLOSURE>, [stringValue('k'), stringValue('u.png')]);

    expect(flush().commands).toEqual([{ type: 'load_image', key: 'k', url: 'u.png' }]);
  });
  describe('the rest of the API', () => {
    const bool = (value: boolean): TypedValue<DataType.BOOLEAN> => ({ type: DataType.BOOLEAN, value });
    const pair = async (handler: TestDataHandler, name: string, value: TypedValue<DataType>) => handler.pair_make(stringValue(name), value);

    it('creates a config from a list of pairs, with functions turned into callbacks', async () => {
      const { handler, plugin, flush } = setup();
      const callback = await closureFromFunction(
        handler,
        { args: [] as const, returnType: DataType.VOID },
        async () => {}
      );
      const list = await handler.pair_make(
        await pair(handler, 'volume', numberValue(0.5)),
        await handler.pair_make(await pair(handler, 'onDone', callback), { type: DataType.EMPTY_LIST, value: null })
      );
      const config = await runAsyncGenerator(plugin.create_config(list));
      await runAsyncGenerator(plugin.load_sound(stringValue('s'), stringValue('s.mp3')));
      await runAsyncGenerator(plugin.play_sound(stringValue('s'), config));

      expect(flush().commands.at(-1)).toEqual({
        type: 'play_sound',
        key: 's',
        config: { volume: 0.5, onDone: { $callback: 0 } }
      });
    });

    it('creates a config from a flat array, which is how a list arrives from Source and Python', async () => {
      const { handler, plugin, flush } = setup();
      const flatPair = async (name: string, value: TypedValue<DataType>) => {
        const array = await handler.array_make(DataType.ANY, 2, { type: DataType.VOID, value: undefined });
        await handler.array_set(array, 0, stringValue(name));
        await handler.array_set(array, 1, value);
        return array;
      };
      const list = await handler.array_make(DataType.ANY, 2, { type: DataType.VOID, value: undefined });
      await handler.array_set(list, 0, await flatPair('volume', numberValue(0.5)));
      await handler.array_set(list, 1, await flatPair('rate', numberValue(2)));
      const single = await handler.array_make(DataType.ANY, 1, { type: DataType.VOID, value: undefined });
      await handler.array_set(single, 0, await flatPair('loop', bool(true)));

      const config = await runAsyncGenerator(plugin.create_config(list as unknown as TypedValue<DataType.LIST>));
      const oneEntry = await runAsyncGenerator(plugin.create_config(single as unknown as TypedValue<DataType.LIST>));
      await runAsyncGenerator(plugin.load_sound(stringValue('s'), stringValue('s.mp3')));
      await runAsyncGenerator(plugin.play_sound(stringValue('s'), config));
      await runAsyncGenerator(plugin.play_sound(stringValue('s'), oneEntry));

      expect(flush().commands.slice(-2)).toEqual([
        { type: 'play_sound', key: 's', config: { volume: 0.5, rate: 2 } },
        { type: 'play_sound', key: 's', config: { loop: true } }
      ]);
    });

    it('builds an animation from a list of frames through the exported function', async () => {
      const { handler, plugin, flush } = setup();
      await plugin.initialise();
      const sheetConfig = await runAsyncGenerator(
        plugin.create_spritesheet_config(numberValue(8), numberValue(8), numberValue(0), numberValue(0), numberValue(0))
      );
      await runAsyncGenerator(plugin.load_spritesheet(stringValue('walk'), stringValue('w.png'), sheetConfig));
      const sheetFrames = await runAsyncGenerator(plugin.create_anim_spritesheet_frame_configs(stringValue('walk')));
      const extra = await runAsyncGenerator(plugin.create_anim_frame_config(stringValue('idle'), numberValue(100), bool(true)));
      const frames = await handler.pair_make(
        await handler.pair_head(sheetFrames as TypedValue<DataType.PAIR>),
        await handler.pair_make(extra, { type: DataType.EMPTY_LIST, value: null })
      );

      const createAnimConfig = plugin.exports.find(each => each.symbol === 'create_anim_config')!;
      const anim = await callClosure(handler, createAnimConfig.value as TypedValue<DataType.CLOSURE>, [
        stringValue('walking'), frames, numberValue(12), numberValue(0), numberValue(-1), bool(false), bool(true), bool(false)
      ]);
      await runAsyncGenerator(plugin.create_anim(anim as TypedValue<DataType.OPAQUE>));

      expect((flush().commands.at(-1) as any).config.frames).toEqual([
        { $spritesheetFrames: 'walk' },
        { key: 'idle', duration: 100, visible: true }
      ]);
    });

    it('creates shapes, containers and awards, and adds objects to a container', async () => {
      const { plugin, flush } = setup();
      const rect = await runAsyncGenerator(plugin.create_rect(numberValue(1), numberValue(2), numberValue(3), numberValue(4), numberValue(0xff), numberValue(0.5)));
      const ellipse = await runAsyncGenerator(plugin.create_ellipse(numberValue(1), numberValue(2), numberValue(3), numberValue(4), numberValue(0), numberValue(1)));
      const container = await runAsyncGenerator(plugin.create_container(numberValue(5), numberValue(6)));
      await runAsyncGenerator(plugin.create_award(numberValue(7), numberValue(8), stringValue('a1')));
      await runAsyncGenerator(plugin.add_to_container(container, rect));
      await runAsyncGenerator(plugin.add_to_container(container, ellipse));

      expect(flush().commands).toEqual([
        { type: 'create_rect', id: 0, x: 1, y: 2, width: 3, height: 4, fill: 255, alpha: 0.5 },
        { type: 'create_ellipse', id: 1, x: 1, y: 2, width: 3, height: 4, fill: 0, alpha: 1 },
        { type: 'create_container', id: 2, x: 5, y: 6 },
        { type: 'create_award', id: 3, x: 7, y: 8, awardKey: 'a1' },
        { type: 'add_to_container', container: 2, id: 0 },
        { type: 'add_to_container', container: 2, id: 1 }
      ]);
    });

    it('records the setters', async () => {
      const { plugin, flush } = setup();
      const rect = await runAsyncGenerator(plugin.create_rect(numberValue(0), numberValue(0), numberValue(1), numberValue(1), numberValue(0), numberValue(1)));
      await runAsyncGenerator(plugin.set_display_size(rect, numberValue(10), numberValue(20)));
      await runAsyncGenerator(plugin.set_origin(rect, numberValue(0.5), numberValue(0.5)));
      await runAsyncGenerator(plugin.set_scale(rect, numberValue(2), numberValue(3)));
      await runAsyncGenerator(plugin.set_rotation(rect, numberValue(1.5)));

      expect(flush().commands.slice(1)).toEqual([
        { type: 'set_display_size', id: 0, x: 10, y: 20 },
        { type: 'set_origin', id: 0, x: 0.5, y: 0.5 },
        { type: 'set_scale', id: 0, x: 2, y: 3 },
        { type: 'set_rotation', id: 0, rad: 1.5 }
      ]);
    });

    it('flips only images and texts, and adds only to containers', async () => {
      const { plugin } = setup();
      const rect = await runAsyncGenerator(plugin.create_rect(numberValue(0), numberValue(0), numberValue(1), numberValue(1), numberValue(0), numberValue(1)));

      await expect(runAsyncGenerator(plugin.set_flip(rect, bool(true), bool(false)))).rejects.toThrow(
        'set_flip: expected a game object of type image or text.'
      );
      await expect(runAsyncGenerator(plugin.add_to_container(rect, rect))).rejects.toThrow(
        'add_to_container: expected a game object of type container.'
      );
    });

    it('refuses an image or a sound that was not loaded', async () => {
      const { plugin } = setup();
      const config = await runAsyncGenerator(plugin.create_config(emptyList));

      await expect(
        runAsyncGenerator(plugin.create_image(numberValue(0), numberValue(0), stringValue('nope')))
      ).rejects.toThrow('create_image: nope is not associated with any image');
      await expect(runAsyncGenerator(plugin.play_sound(stringValue('nope'), config))).rejects.toThrow(
        'play_sound: nope is not associated with any sound'
      );
    });

    it('creates images from spritesheets and an animation from their frames', async () => {
      const { plugin, flush } = setup();
      const sheetConfig = await runAsyncGenerator(
        plugin.create_spritesheet_config(numberValue(32), numberValue(32), numberValue(0), numberValue(0), numberValue(0))
      );
      await runAsyncGenerator(plugin.load_spritesheet(stringValue('walk'), stringValue('walk.png'), sheetConfig));
      const frames = await runAsyncGenerator(plugin.create_anim_spritesheet_frame_configs(stringValue('walk')));
      const anim = await runAsyncGenerator(
        plugin.create_anim_config(stringValue('walking'), frames, numberValue(12), numberValue(0), numberValue(-1), bool(false), bool(true), bool(false))
      );
      await runAsyncGenerator(plugin.create_anim(anim));
      const image = await runAsyncGenerator(plugin.create_image(numberValue(0), numberValue(0), stringValue('walk')));
      await runAsyncGenerator(plugin.play_anim_on_image(image, stringValue('walking')));

      expect(flush().commands).toEqual([
        {
          type: 'load_spritesheet',
          key: 'walk',
          url: 'walk.png',
          config: { frameWidth: 32, frameHeight: 32, startFrame: 0, margin: 0, spacing: 0 }
        },
        {
          type: 'create_anim',
          config: {
            key: 'walking',
            frames: [{ $spritesheetFrames: 'walk' }],
            frameRate: 12,
            duration: null,
            repeat: -1,
            yoyo: false,
            showOnStart: true,
            hideOnComplete: false
          }
        },
        { type: 'create_image', id: 0, x: 0, y: 0, assetKey: 'walk' },
        { type: 'play_anim', id: 0, key: 'walking' }
      ]);
    });

    it('records a tween whose functions are callbacks that run on the host\'s event', async () => {
      const { handler, plugin, flush, send, sent } = setup();
      const done = vi.fn();
      const onComplete = await closureFromFunction(handler, { args: [] as const, returnType: DataType.VOID }, async () => done());
      const onLoop = await closureFromFunction(handler, { args: [] as const, returnType: DataType.VOID }, async () => {});
      const rect = await runAsyncGenerator(plugin.create_rect(numberValue(0), numberValue(0), numberValue(1), numberValue(1), numberValue(0), numberValue(1)));
      const tween = await runAsyncGenerator(
        plugin.create_tween_config(stringValue('x'), numberValue(100), numberValue(0), numberValue(500), stringValue('Power0'), onComplete, bool(false), numberValue(0), numberValue(0), onLoop)
      );
      await runAsyncGenerator(plugin.add_tween(rect, tween));

      expect(flush().commands.at(-1)).toEqual({
        type: 'add_tween',
        id: 0,
        config: {
          x: 100,
          delay: 0,
          duration: 500,
          ease: 'Power0',
          onComplete: { $callback: 0 },
          yoyo: false,
          loop: 0,
          loopDelay: 0,
          onLoop: { $callback: 1 }
        }
      });

      sent.length = 0;
      send({ type: 'event', listenerId: 0 });
      await vi.waitFor(() => expect(sent).toHaveLength(1));
      expect(done).toHaveBeenCalledTimes(1);
    });

    it('makes the other configs', async () => {
      const { plugin, flush } = setup();
      const text = await runAsyncGenerator(
        plugin.create_text_config(stringValue('Courier'), stringValue('16px'), stringValue('#fff'), stringValue('#000'), numberValue(2), stringValue('left'))
      );
      const interactive = await runAsyncGenerator(plugin.create_interactive_config(bool(true), bool(true), bool(false), numberValue(1)));
      const rect = await runAsyncGenerator(plugin.create_rect(numberValue(0), numberValue(0), numberValue(1), numberValue(1), numberValue(0), numberValue(1)));
      await runAsyncGenerator(plugin.set_interactive(rect, interactive));
      await runAsyncGenerator(plugin.create_text(numberValue(0), numberValue(0), stringValue('hi'), text));

      expect(flush().commands.slice(1)).toEqual([
        { type: 'set_interactive', id: 0, config: { draggable: true, useHandCursor: true, pixelPerfect: false, alphaTolerance: 1 } },
        {
          type: 'create_text',
          id: 1,
          x: 0,
          y: 0,
          text: 'hi',
          config: { fontFamily: 'Courier', fontSize: '16px', color: '#fff', stroke: '#000', strokeThickness: 2, align: 'left' }
        }
      ]);
    });
  });
});
