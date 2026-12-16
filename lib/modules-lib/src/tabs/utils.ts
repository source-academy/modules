import type { IconName } from '@blueprintjs/core';
import type React from 'react';

export type TabDefinition = {
  iconName: IconName;
  label: string;
  toSpawn?: () => boolean;
  body: () => React.ReactNode;
};

/**
 * Helper for typing tabs
 * @category Utilities
 */
export function defineTab<T extends TabDefinition>(tab: T) {
  return tab;
}
