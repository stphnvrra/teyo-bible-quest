import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function loadLegacyBank() {
  const questions: string[] = [];
  const pairs: { left: string; right: string }[] = [];
  for (const file of readdirSync(join(process.cwd(), 'data/questions'))) {
    if (!file.endsWith('.json')) continue;
    const items: unknown = JSON.parse(readFileSync(join(process.cwd(), 'data/questions', file), 'utf8'));
    if (!Array.isArray(items)) continue;
    for (const q of items) {
      if (q && typeof q.question === 'string') questions.push(q.question);
      if (Array.isArray(q?.matchPairs)) for (const p of q.matchPairs)
        if (typeof p?.left === 'string' && typeof p?.right === 'string') pairs.push(p);
    }
  }
  return { questions, pairs };
}
