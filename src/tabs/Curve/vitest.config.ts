// Curve Tab vitest.config
import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    root: import.meta.dirname,
    name: 'Curve Tab',
    browser: {
      enabled: true,
    }
  }
});
