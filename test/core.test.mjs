import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { workspacePath, relevantMemory, extractText } from '../core.mjs';

test('workspace paths stay relative', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'agent-test-'));
  try {
    assert.equal(await workspacePath(root, 'src/example.mjs'), path.join(await fs.realpath(root), 'src', 'example.mjs'));
    for (const p of ['../outside', '/absolute', 'a/../b', 'C:\\outside', 'a//b', 'a\\b']) {
      await assert.rejects(workspacePath(root, p));
    }
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test('feedback is ranked by matching task words', () => {
  const entries = [{ task: 'write calculator', feedback: 'Use tests' }, { task: 'draw diagram', feedback: 'Use labels' }];
  assert.deepEqual(relevantMemory(entries, 'calculator'), [entries[0]]);
  assert.deepEqual(relevantMemory(entries, 'unrelated'), []);
});

test('extracts text from response messages', () => {
  assert.equal(extractText({ output: [{ type: 'message', content: [{ type: 'output_text', text: 'hello' }] }] }), 'hello');
  assert.equal(extractText({}), '');
});
