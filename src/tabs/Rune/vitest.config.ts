// Rune Tab vitest.config.js
import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    root: import.meta.dirname,
    name: 'Rune Tab',
    browser: {
      enabled: true,
    }
  }
});
