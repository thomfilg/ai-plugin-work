'use strict';

/**
 * Heredoc bodies in a Bash command (PROT-348).
 *
 * A Bash `trigger_pretool` spec matches the JSON of the whole tool input, so
 * words inside a heredoc body (a note, a script, a PR body) fire memories
 * about commands nobody ran. A memory with `pretool_ignore_heredoc: true`
 * matches against the command with each heredoc body removed. The opener line
 * is kept whole, so `cat <<'EOF' > path` still shows its redirect target.
 * An unterminated heredoc is removed to the end, as bash reads it.
 */
const HEREDOC =
  /((?<!<)<<(?!<)-?[ \t]*(['"]?)([A-Za-z_][\w-]*)\2[^\n]*)\n[\s\S]*?(?:\n[ \t]*\3[ \t]*(?=\n|$)|$)/g;

function stripHeredocBodies(command) {
  if (typeof command !== 'string' || !command.includes('<<')) return command;
  return command.replace(HEREDOC, '$1');
}

function pretoolArgBlob(memory, toolInput) {
  const input = toolInput || {};
  if (!memory || !memory.pretoolIgnoreHeredoc || typeof input.command !== 'string') {
    return JSON.stringify(input);
  }
  return JSON.stringify({ ...input, command: stripHeredocBodies(input.command) });
}

module.exports = { stripHeredocBodies, pretoolArgBlob };
