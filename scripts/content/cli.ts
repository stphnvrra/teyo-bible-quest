import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { effectiveReviewStatus, unresolvedSemanticChecks, validateContent, type Batch } from './validation';
import { prepareRows, renderSql } from './import-sql';
import { loadLegacyBank } from './legacy';
import { legacyItems } from './semantic-candidates';
import { archiveBatch, readArchives } from './archive';

const root = join(process.cwd(), 'content/bible-quest');
const args = process.argv.slice(2);
const sql = args.includes('--sql');
const commit = args.includes('--commit');
const batchArg = args.indexOf('--batch');
const onlyFile = batchArg < 0 ? undefined : args[batchArg + 1];
if (commit && !sql || batchArg >= 0 && (!onlyFile || !sql)) {
  console.error('Usage: content:validate | content:import -- --dry-run | content:import -- --sql --batch <relative batch path> [--commit]');
  process.exit(2);
}

function files(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : entry.name.endsWith('.json') ? [path] : [];
  });
}
const paths = ['ot', 'nt', 'quiz', 'pairs', 'match-pairs'].flatMap(dir => files(join(root, dir))).sort();
const batches: Batch[] = paths.map(path => ({
  file: relative(root, path), records: JSON.parse(readFileSync(path, 'utf8')) as unknown,
}));
const reviewPath = join(root, 'reviews.json');
const reviews: unknown = existsSync(reviewPath) ? JSON.parse(readFileSync(reviewPath, 'utf8')) : [];
const legacy = loadLegacyBank();
const result = validateContent(batches, reviews, legacy.questions, legacy.pairs, legacyItems());
if (onlyFile && !batches.some(b => b.file === onlyFile)) {
  console.error('Unknown batch: ' + onlyFile); process.exit(2);
}
if (result.errors.length) {
  console.error(JSON.stringify({ errors: result.errors, possibleDuplicates: result.possibleDuplicates }, null, 2));
  process.exit(1);
}
const { rows, awaitingGroup } = prepareRows(result, onlyFile);
if (sql) {
  if (!onlyFile) { console.error('Select one batch with --batch when emitting SQL.'); process.exit(2); }
  if (!rows.length) { console.error('No approved complete rows in this batch.'); process.exit(1); }
  process.stdout.write(renderSql(rows.map(r => r.row), commit));
} else {
  const archives = readArchives(root);
  const batchFiles = batches.map(b => b.file);
  const archiveCounts = new Map<string, number>();
  for (const entry of archives) {
    const file = archiveBatch(entry.archiveFile, batchFiles);
    if (file) archiveCounts.set(file, (archiveCounts.get(file) ?? 0) + 1);
  }
  const flagged = new Set(result.possibleDuplicates.map(d => d.id));
  const status = (entry: (typeof result.entries)[number]) => effectiveReviewStatus(entry.item, result, flagged);
  const batchesReport = batches.map(({ file }) => {
    const entries = result.entries.filter(e => e.file === file);
    const rejectedArchive = archiveCounts.get(file) ?? 0;
    return {
      file, generated: entries.length + rejectedArchive, active: entries.length, quiz: entries.filter(e => e.item.kind === 'quiz').length,
      pairs: entries.filter(e => e.item.kind === 'pair').length,
      approved: entries.filter(e => status(e) === 'approved').length,
      rejected: entries.filter(e => status(e) === 'rejected').length + rejectedArchive,
      pending: entries.filter(e => status(e) === 'pending').length,
      rowsReady: rows.filter(r => r.file === file).length,
      itemsReady: rows.filter(r => r.file === file).reduce((n, r) => n + r.itemCount, 0),
    };
  });
  const by = (field: 'book' | 'difficulty' | 'category' | 'kind', approvedOnly = false) => {
    const counts: Record<string, number> = {};
    for (const entry of result.entries) {
      if (approvedOnly && status(entry) !== 'approved') continue;
      const key = entry.item[field];
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  };
  console.log(JSON.stringify({
    mode: 'local preview', generated: result.entries.length + archives.length, active: result.entries.length, reviews: result.reviews.size,
    approved: result.entries.filter(e => status(e) === 'approved').length,
    rejected: result.entries.filter(e => status(e) === 'rejected').length + archives.length,
    archivedWithoutBatchAttribution: archives.length - [...archiveCounts.values()].reduce((n, count) => n + count, 0),
    pending: result.entries.filter(e => status(e) === 'pending').length,
    rowsReady: rows.length, itemsReady: rows.reduce((n, r) => n + r.itemCount, 0), awaitingGroup,
    byKind: by('kind'), byDifficulty: by('difficulty'), byBook: by('book'), byCategory: by('category'),
    approvedByKind: by('kind', true), approvedByDifficulty: by('difficulty', true),
    approvedByBook: by('book', true), approvedByCategory: by('category', true),
    possibleDuplicates: result.possibleDuplicates,
    duplicateReviewRequired: [...new Set(result.possibleDuplicates.map(d => d.id))].filter(id =>
      result.reviews.get(id)?.duplicateCheck !== 'duplicate' &&
      (result.reviews.get(id)?.duplicateCheck !== 'distinct' || unresolvedSemanticChecks(id, result).length > 0)),
    batches: batchesReport,
  }, null, 2));
}
