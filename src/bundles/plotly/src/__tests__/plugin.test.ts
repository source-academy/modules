import { describe, expect, test, vi } from 'vitest';
import PlotlyModulePlugin from '..';

function makePlugin() {
  const sentMessages: unknown[] = [];
  let channelSubscriber!: (message: { type: 'request' }) => void;
  let finishLoading!: () => void;
  const loadTab = vi.fn(() => new Promise<void>(resolve => {
    finishLoading = resolve;
  }));
  const channel = {
    send: vi.fn(message => sentMessages.push(message)),
    subscribe: vi.fn(subscriber => {
      channelSubscriber = subscriber;
    }),
    unsubscribe: vi.fn(),
    close: vi.fn(),
    name: 'plotly-test-channel'
  };
  const plugin = new PlotlyModulePlugin({} as any, [channel] as any, {} as any, {
    tabs: ['plotly'],
    loadTab
  });
  // The drawing functions all end in __display
  const display = (data: object) => (plugin as any).__display({ data });

  return {
    sentMessages,
    display,
    request: () => channelSubscriber({ type: 'request' }),
    finishLoading: () => finishLoading(),
    loadTab
  };
}

describe(PlotlyModulePlugin, () => {
  test('a tab that asked while loading gets the first drawing as soon as it has loaded', async () => {
    const { sentMessages, display, request, finishLoading, loadTab } = makePlugin();

    const first = display({ x: 1 });
    await vi.waitFor(() => expect(loadTab).toHaveBeenCalledOnce());
    expect(sentMessages).toHaveLength(0);

    request();
    finishLoading();
    await first;
    expect(sentMessages).toHaveLength(1);
    expect(sentMessages[0]).toMatchObject({ type: 'render', data: { x: 1 } });

    // A second request does not send it again
    request();
    expect(sentMessages).toHaveLength(1);
  });

  test('a tab that asked while loading gets a later drawing immediately', async () => {
    const { sentMessages, display, request, finishLoading, loadTab } = makePlugin();

    const first = display({ x: 1 });
    await vi.waitFor(() => expect(loadTab).toHaveBeenCalledOnce());
    request();
    finishLoading();
    await first;

    await display({ x: 2 });
    expect(sentMessages).toHaveLength(2);
  });

  test('a tab that asks after loading gets the drawings that waited for it', async () => {
    const { sentMessages, display, request, finishLoading, loadTab } = makePlugin();

    const first = display({ x: 1 });
    await vi.waitFor(() => expect(loadTab).toHaveBeenCalledOnce());
    finishLoading();
    await first;
    expect(sentMessages).toHaveLength(0);

    request();
    expect(sentMessages).toHaveLength(1);
    request();
    expect(sentMessages).toHaveLength(1);
  });
});
