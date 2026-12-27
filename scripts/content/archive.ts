import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

type ArchivedItem = { kind: 'quiz' | 'pair' };
export type ArchivedEntry = { item: ArchivedItem; reason?: string; review?: { reason?: string }; archiveFile: string };

export function readArchives(root: string): ArchivedEntry[] {
  const visit = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? visit(path) : entry.name.endsWith('.json') ? [path] : [];
  });
  return visit(join(root, 'rejected')).flatMap(path => {
    const entries: unknown = JSON.parse(readFileSync(path, 'utf8'));
    if (!Array.isArray(entries)) throw new Error('Invalid rejection archive ' + path);
    return (entries as Omit<ArchivedEntry, 'archiveFile'>[]).map(entry => ({ ...entry, archiveFile: basename(path) }));
  });
}

// Only attribute archives when the filename or an explicit mapping identifies the batch.
export function archiveBatch(archiveFile: string, batchFiles: string[]): string | undefined {
  const explicit: Record<string, string> = { 'history-hebron-overlap.json': 'pairs/pairs-history-001.json' };
  if (explicit[archiveFile]) return explicit[archiveFile];
  const stem = archiveFile.replace(/(?:-(?:exact|independent))?-reviewed\.json$/, '')
    .replace(/-author-screen\.json$/, '').replace(/\.json$/, '');
  return batchFiles.find(file => basename(file, '.json') === stem);
}
