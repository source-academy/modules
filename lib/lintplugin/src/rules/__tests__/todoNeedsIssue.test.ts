import { RuleTester } from '@typescript-eslint/rule-tester';
import todoNeedsIssue from '../todoNeedsIssue';

describe('todo-needs-issue', () => {
  const tester = new RuleTester();
  tester.run('todo-needs-issue', todoNeedsIssue, {
    valid: [
      '// TODO(#123): tracked',
      '/* FIXME(#42): tracked */',
      '// see the TODO above',
      'const text = "TODO: not a comment";'
    ],
    invalid: [
      { code: '// TODO', errors: [{ messageId: 'missingIssue' }] },
      { code: '// FIXME: broken', errors: [{ messageId: 'missingIssue' }] },
      { code: '/*\n * TODO: missing issue\n */', errors: [{ messageId: 'missingIssue' }] },
      { code: '// Please fix this TODO: later', errors: [{ messageId: 'missingIssue' }] }
    ]
  });
});
