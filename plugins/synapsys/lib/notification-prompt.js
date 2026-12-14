'use strict';

/**
 * A UserPromptSubmit whose prompt is nothing but harness task notifications
 * (`<task-notification>…</task-notification>`: a background command or agent
 * finished) is not a person's message. Its `<summary>` repeats the command's
 * own description ("commit and push", "run the tests"), which matched prompt
 * triggers and re-injected memories on every background completion; in one
 * measured session that was a ~1.6k-character delivery-protocol summary per
 * notification. The dispatcher matches nothing for such a prompt.
 *
 * Any text outside the blocks (a person's words) keeps normal matching.
 * `SYNAPSYS_MATCH_NOTIFICATIONS=1` restores matching on notifications.
 */

const NOTIFICATION_BLOCK = /<task-notification>[\s\S]*?<\/task-notification>/g;

function isNotificationOnly(prompt, env = process.env) {
  if (env.SYNAPSYS_MATCH_NOTIFICATIONS === '1') return false;
  if (typeof prompt !== 'string' || !prompt.includes('<task-notification>')) return false;
  return prompt.replace(NOTIFICATION_BLOCK, '').trim() === '';
}

module.exports = { isNotificationOnly };
