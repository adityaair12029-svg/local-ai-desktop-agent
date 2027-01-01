import * as fs from 'node:fs/promises';
import path from 'node:path';

export async function workspacePath(root, relative) {
  if (typeof relative !== 'string' || !relative || path.isAbsolute(relative) || /[:\\]/.test(relative)) throw new Error('Use a relative path with forward slashes.');
  const parts = relative.split('/');
  if (parts.some(p => !p || p === '.' || p === '..')) throw new Error('Invalid path segment.');
  let current = await fs.realpath(root);
  for (const part of parts) {
    current = path.join(current, part);
    try {
      const stat = await fs.lstat(current);
      if (stat.isSymbolicLink()) throw new Error('Links are not supported in the workspace.');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return current;
}

const tokens = s => s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];

// Train a small multinomial Naive Bayes classifier from task/correction pairs.
// The correction text is the class label. Training is local and repeatable.
export function trainFeedbackModel(entries) {
  const classes = new Map(), vocabulary = new Set();
  for (const entry of entries) {
    if (typeof entry.task !== 'string' || typeof entry.feedback !== 'string') continue;
    if (!classes.has(entry.feedback)) classes.set(entry.feedback, { examples: 0, total: 0, counts: new Map() });
    const c = classes.get(entry.feedback);
    c.examples++;
    for (const word of tokens(entry.task)) {
      vocabulary.add(word);
      c.total++;
      c.counts.set(word, (c.counts.get(word) ?? 0) + 1);
    }
  }
  return { classes, vocabulary, examples: [...classes.values()].reduce((n, c) => n + c.examples, 0) };
}

export function relevantMemory(entries, query, limit = 5) {
  const model = trainFeedbackModel(entries);
  const words = tokens(query).filter(w => model.vocabulary.has(w));
  if (!words.length) return [];
  const scores = new Map();
  for (const [label, c] of model.classes) {
    let score = Math.log(c.examples / model.examples);
    for (const word of words) score += Math.log(((c.counts.get(word) ?? 0) + 1) / (c.total + model.vocabulary.size));
    scores.set(label, score);
  }
  return entries.map((entry, index) => ({
    entry, index, overlap: tokens(entry.task).filter(w => words.includes(w)).length,
    score: scores.get(entry.feedback) ?? -Infinity
  })).filter(x => x.overlap > 0).sort((a, b) => b.score - a.score || b.overlap - a.overlap || b.index - a.index)
    .slice(0, limit).map(x => x.entry);
}

export function extractText(response) {
  return (response.output ?? []).filter(x => x.type === 'message')
    .flatMap(x => x.content ?? []).filter(x => x.type === 'output_text').map(x => x.text).join('');
}

export const actionSchema = {
  type: 'object', additionalProperties: false,
  properties: {
    action: { type: 'string', enum: ['list', 'read', 'write', 'screenshot', 'click', 'type', 'scroll', 'key', 'finish'] },
    path: { type: 'string' }, content: { type: 'string' },
    x: { type: 'integer' }, y: { type: 'integer' }, message: { type: 'string' }
  },
  required: ['action', 'path', 'content', 'x', 'y', 'message']
};
