import type { IconName } from '@blueprintjs/core';
import type React from 'react';

export type TabDefinition = {
  iconName: IconName;
  label: string;
  toSpawn?: () => boolean;
  body: () => React.ReactNode;
};

/**
 * Checks a tab definition while preserving its specific type.
 * @category Utilities
 * @param tab the tab definition
 * @returns the supplied definition with its specific type preserved
 */
export function defineTab<T extends TabDefinition>(tab: T) {
  return tab;
}
