'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { stripHeredocBodies } = require('../heredoc');
const { matchPreTool } = require('../matcher');

const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });
const memory = (extra = {}) => ({
  name: 'symlink-rule',
  events: ['PreToolUse'],
  triggerPretool: ['Bash:\\bln\\s+-s'],
  ...extra,
});

describe('stripHeredocBodies', () => {
  it('drops the body and keeps the opener line with its redirect', () => {
    const cmd = "cat <<'EOF' > notes.md\nrun ln -s a b\nEOF\necho done";
    assert.equal(stripHeredocBodies(cmd), "cat <<'EOF' > notes.md\necho done");
  });

  it('handles <<- with an indented terminator, and an unterminated body', () => {
    assert.equal(stripHeredocBodies('cat <<-END\n\tln -s a b\n\tEND\nls'), 'cat <<-END\nls');
    assert.equal(stripHeredocBodies('python3 - <<PY\nln -s'), 'python3 - <<PY');
  });

  it('leaves here-strings and commands without heredocs alone', () => {
    assert.equal(stripHeredocBodies('grep x <<< "ln -s a b"'), 'grep x <<< "ln -s a b"');
    assert.equal(stripHeredocBodies('ln -s a b'), 'ln -s a b');
  });
});

describe('pretool_ignore_heredoc in matchPreTool', () => {
  const noteOnly = bash("cat <<'EOF' > notes.md\nnever run ln -s here\nEOF");

  it('is off by default: a word in a heredoc body still fires', () => {
    assert.equal(matchPreTool(memory(), noteOnly).fired, true);
  });

  it('on: the body no longer fires, the command itself still does', () => {
    const m = memory({ pretoolIgnoreHeredoc: true });
    assert.equal(matchPreTool(m, noteOnly).fired, false);
    assert.equal(matchPreTool(m, bash('ln -s a b')).fired, true);
    assert.equal(matchPreTool(m, bash("ln -s a b && cat <<'EOF'\nx\nEOF")).fired, true);
  });
});
