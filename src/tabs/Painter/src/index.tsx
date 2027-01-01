import { IconNames } from '@blueprintjs/icons';
import {
  PAINTER_CHANNEL_ID,
  PAINTER_TAB_ID,
  PAINTER_WEB_ID,
  type PainterChannelMessage,
  type PainterRenderMessage
} from '@sourceacademy/bundle-painter/protocol';
import type { ITabService, Tab } from '@sourceacademy/common-tabs';
import { checkIsPluginClass, type IChannel, type IConduit, type IPlugin } from '@sourceacademy/conductor/conduit';
import Modal from '@sourceacademy/modules-lib/tabs/ModalDiv';
import MultiItemDisplay from '@sourceacademy/modules-lib/tabs/MultiItemDisplay';
import { createElement, useState, useSyncExternalStore } from 'react';
import Plot from 'react-plotly.js';

export function PainterTab({ messages }: { messages: readonly PainterRenderMessage[] }) {
  const [selected, setSelected] = useState<PainterRenderMessage | null>(null);

  return (
    <div>
      <Modal open={selected !== null} height='90vh' width='80vw' handleClose={() => setSelected(null)}>
        <>{selected && <Plot data={[selected.data]} layout={selected.layout} />}</>
      </Modal>
      <MultiItemDisplay
        elements={messages.map((message, index) => (
          <div key={index.toString()}>
            <div
              onClick={() => setSelected(message)}
              style={{
                cursor: 'pointer',
                padding: '5px 10px',
                backgroundColor: '#474F5E',
                border: '1px solid #aaa',
                borderRadius: '4px',
                display: 'inline-block'
              }}
            >
              Popout plot
            </div>
            <Plot data={[message.data]} layout={message.layout} />
          </div>
        ))}
      />
    </div>
  );
}

// eslint-disable-next-line @sourceacademy/tab-type
export default class PainterTabPlugin implements IPlugin {
  readonly id = PAINTER_WEB_ID;
  static readonly channelAttach = [PAINTER_CHANNEL_ID];

  private readonly __painterChannel: IChannel<PainterChannelMessage>;
  private readonly __tabService: ITabService;
  private readonly __listeners = new Set<() => void>();
  private __messages: readonly PainterRenderMessage[] = [];

  private readonly __handleMessage = (message: PainterChannelMessage) => {
    if (message.type === 'request') return;
    this.__messages = [...this.__messages, message];
    this.__listeners.forEach(listener => listener());
    this.__tabService.showTab(PAINTER_TAB_ID);
  };

  constructor(_conduit: IConduit, [painterChannel]: IChannel<any>[], tabService: ITabService) {
    if (!painterChannel) {
      throw new Error('Painter channel is required but was not provided.');
    }

    this.__painterChannel = painterChannel as IChannel<PainterChannelMessage>;
    this.__tabService = tabService;

    const subscribe = (listener: () => void) => this.subscribe(listener);
    const getMessages = () => this.getMessages();
    function PainterPluginTab() {
      const messages = useSyncExternalStore(subscribe, getMessages);
      return createElement(PainterTab, { messages });
    }

    const tab = {
      id: PAINTER_TAB_ID,
      iconName: IconNames.SCATTER_PLOT,
      body: createElement(PainterPluginTab),
      label: 'Painter Tab',
      disabled: false
    } satisfies Tab;
    this.__tabService.registerTab(tab);
    this.__painterChannel.subscribe(this.__handleMessage);
    this.__painterChannel.send({ type: 'request' });
  }

  getMessages(): readonly PainterRenderMessage[] {
    return this.__messages;
  }

  subscribe(listener: () => void): () => void {
    this.__listeners.add(listener);
    return () => this.__listeners.delete(listener);
  }

  destroy(): void {
    this.__painterChannel.unsubscribe(this.__handleMessage);
  }
}
checkIsPluginClass(PainterTabPlugin);
