'use strict';
// SessionStart resets the per-session ledger only when the new context lacks
// the bodies delivered before: startup, clear and compact. A resume (restarted
// worker, `claude --resume`) reloads the same conversation, so a repeat keeps
// its one-line reminder instead of the full body.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const DISPATCHER = path.resolve(__dirname, '..', '..', 'hooks', 'synapsys.js');
const SESSION_ID = 'ledger-resume-session';
const BODY = 'SENTINEL-BODY-resume-memory';

function setup() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'synapsys-resume-'));
  const home = path.join(base, 'home');
  const cwd = path.join(base, 'project');
  const storeDir = path.join(cwd, '.workflow', 'synapsys');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(storeDir, { recursive: true });
  fs.writeFileSync(
    path.join(storeDir, '.synapsys.json'),
    JSON.stringify({ kind: 'local', projectName: 'resume-fixture', schemaVersion: 1 })
  );
  fs.writeFileSync(
    path.join(storeDir, 'resume-memory.md'),
    '---\nname: resume-memory\ndescription: d\nevents: UserPromptSubmit\ntrigger_prompt: RESUMETRIGGER\ninject: full\n---\n' +
      BODY +
      '\n'
  );
  return { base, home, cwd };
}

function run(event, payload, home) {
  const env = { ...process.env, HOME: home, SYNAPSYS_NO_SETUP_HINT: '1' };
  delete env.CLAUDE_CODE_SESSION_ID;
  delete env.SYNAPSYS_TELEMETRY;
  const r = spawnSync(process.execPath, [DISPATCHER, event], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    env,
  });
  return r.stdout || '';
}

function promptAfterStart(source) {
  const fx = setup();
  try {
    const prompt = { cwd: fx.cwd, session_id: SESSION_ID, prompt: 'RESUMETRIGGER' };
    assert.match(
      run('UserPromptSubmit', prompt, fx.home),
      new RegExp(BODY),
      'first match carries the body'
    );
    run('SessionStart', { cwd: fx.cwd, session_id: SESSION_ID, source }, fx.home);
    return run('UserPromptSubmit', prompt, fx.home);
  } finally {
    fs.rmSync(fx.base, { recursive: true, force: true });
  }
}

test('a resume keeps the ledger: the repeat is the one-line reminder', () => {
  const out = promptAfterStart('resume');
  assert.doesNotMatch(out, new RegExp(BODY));
  assert.match(
    out,
    /\[synapsys:active\] resume-memory \(fired earlier; full body in this session\)/
  );
});

for (const source of ['compact', 'clear', 'startup']) {
  test(`a ${source} resets the ledger: the body is delivered again`, () => {
    assert.match(promptAfterStart(source), new RegExp(BODY));
  });
}
