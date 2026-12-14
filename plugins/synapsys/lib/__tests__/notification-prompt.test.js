'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { isNotificationOnly } = require('../notification-prompt');

const NOTE =
  '<task-notification>\n<task-id>b1</task-id>\n<status>completed</status>\n' +
  '<summary>Background command "commit and push" completed (exit code 0)</summary>\n</task-notification>';

describe('isNotificationOnly', () => {
  it('is true for one or several notification blocks and whitespace', () => {
    assert.equal(isNotificationOnly(NOTE, {}), true);
    assert.equal(isNotificationOnly(`${NOTE}\n\n${NOTE}\n`, {}), true);
  });

  it('is false when a person wrote anything beside the blocks', () => {
    assert.equal(isNotificationOnly(`${NOTE}\ncommit and push now`, {}), false);
    assert.equal(isNotificationOnly('commit and push', {}), false);
  });

  it('is false for non-strings and when SYNAPSYS_MATCH_NOTIFICATIONS=1', () => {
    assert.equal(isNotificationOnly(undefined, {}), false);
    assert.equal(isNotificationOnly(NOTE, { SYNAPSYS_MATCH_NOTIFICATIONS: '1' }), false);
  });
});

describe('dispatcher on a notification-only prompt', () => {
  const DISPATCHER = path.resolve(__dirname, '..', '..', 'hooks', 'synapsys.js');
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'synapsys-note-'));
  const home = path.join(base, 'home');
  const cwd = path.join(base, 'project');
  const store = path.join(cwd, '.workflow', 'synapsys');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(store, { recursive: true });
  fs.writeFileSync(
    path.join(store, '.synapsys.json'),
    JSON.stringify({ kind: 'local', projectName: 'note-fixture', schemaVersion: 1 })
  );
  fs.writeFileSync(
    path.join(store, 'push-rule.md'),
    '---\nname: push-rule\ndescription: how to push\nevents: UserPromptSubmit\n' +
      'trigger_prompt: \\bcommit and push\\b\ninject: full\n---\nPUSH-RULE-BODY\n'
  );
  const run = (prompt, env = {}) =>
    spawnSync(process.execPath, [DISPATCHER, 'UserPromptSubmit'], {
      input: JSON.stringify({ cwd, session_id: `note-${Math.random()}`, prompt }),
      encoding: 'utf8',
      env: {
        ...process.env,
        HOME: home,
        SYNAPSYS_NO_SETUP_HINT: '1',
        CLAUDE_CODE_SESSION_ID: '',
        ...env,
      },
    }).stdout;

  it("injects nothing for the notification, and the memory still fires on a person's prompt", () => {
    assert.doesNotMatch(run(NOTE), /PUSH-RULE-BODY/);
    assert.match(run('please commit and push'), /PUSH-RULE-BODY/);
    assert.match(run(NOTE, { SYNAPSYS_MATCH_NOTIFICATIONS: '1' }), /PUSH-RULE-BODY/);
  });
});
