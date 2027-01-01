import type { Data, Layout } from 'plotly.js-dist';

export const PAINTER_CHANNEL_ID = 'sourceacademy-painter-channel';
export const PAINTER_RUNNER_ID = 'painter';
export const PAINTER_WEB_ID = 'painter-web';
export const PAINTER_TAB_ID = 'painter';

export type PainterRenderMessage = {
  type: 'render';
  data: Data;
  layout: Partial<Layout>;
};

export type PainterChannelMessage = PainterRenderMessage | { type: 'request' };
