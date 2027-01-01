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

export function relevantMemory(entries, query, limit = 5) {
  const words = s => new Set(s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []);
  const q = words(query);
  return entries.map((entry, index) => ({ entry, index, score: [...words(entry.task)].filter(w => q.has(w)).length }))
    .filter(x => x.score > 0).sort((a, b) => b.score - a.score || b.index - a.index)
    .slice(0, limit).map(x => x.entry);
}

export function extractText(response) {
  return (response.output ?? []).filter(x => x.type === 'message')
    .flatMap(x => x.content ?? []).filter(x => x.type === 'output_text').map(x => x.text).join('');
}

export const actionSchema = {
  type: 'object', additionalProperties: false,
  properties: {
    action: { type: 'string', enum: ['list', 'read', 'write', 'screenshot', 'click', 'type', 'finish'] },
    path: { type: 'string' }, content: { type: 'string' },
    x: { type: 'integer' }, y: { type: 'integer' }, message: { type: 'string' }
  },
  required: ['action', 'path', 'content', 'x', 'y', 'message']
};
