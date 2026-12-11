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
    await runAsyncGenerator(plugin.play_sound(stringValue('ding')));

    expect(sent).toHaveLength(0);

    expect(flush()).toEqual({
      type: 'commands',
      commands: [
        { type: 'load_image', key: 'bg', url: 'bg.png' },
        { type: 'create_image', id: 0, x: 10, y: 20, assetKey: 'bg' },
        { type: 'set_position', id: 0, x: 30, y: 40 },
        { type: 'set_alpha', id: 0, alpha: 0.5 },
        { type: 'add', id: 0 },
        { type: 'play_sound', key: 'ding' }
      ]
    });
    expect(flush().commands).toEqual([]);
  });

  it('gives each game object its own handle', async () => {
    const { plugin, flush } = setup();

    const image = await runAsyncGenerator(
      plugin.create_image(numberValue(0), numberValue(0), stringValue('a'))
    );
    const text = await runAsyncGenerator(
      plugin.create_text(numberValue(1), numberValue(2), stringValue('hello'))
    );
    await runAsyncGenerator(plugin.destroy_obj(text));

    expect(image.value).not.toEqual(text.value);
    expect(flush().commands).toEqual([
      { type: 'create_image', id: 0, x: 0, y: 0, assetKey: 'a' },
      { type: 'create_text', id: 1, x: 1, y: 2, text: 'hello' },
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
        await runAsyncGenerator(plugin.play_sound(stringValue('boom')));
      }
    );
    await runAsyncGenerator(plugin.register_room_script(stringValue('create'), create));

    send({ type: 'call', name: 'create' });
    await vi.waitFor(() => expect(sent).toHaveLength(1));

    expect(calls).toHaveBeenCalledTimes(1);
    expect(sent[0]).toEqual({ type: 'commands', commands: [{ type: 'play_sound', key: 'boom' }] });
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
});
