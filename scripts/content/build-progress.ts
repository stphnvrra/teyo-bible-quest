// Consolidate independent review ledgers and rebuild the resumable progress files.
// Run only after reviewers have finished writing their individual ledgers.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { effectiveReviewStatus, unresolvedSemanticChecks, validateContent, type Batch } from './validation';
import { loadLegacyBank } from './legacy';
import { prepareRows } from './import-sql';
import { normalize } from './schema';
import { legacyItems } from './semantic-candidates';
import { archiveBatch, readArchives } from './archive';

const root = join(process.cwd(), 'content/bible-quest');
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
const write = (name: string, data: unknown) => writeFileSync(join(root, name), JSON.stringify(data, null, 2) + '\n');
function jsonFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = join(dir, e.name);
    return e.isDirectory() ? jsonFiles(p) : e.name.endsWith('.json') ? [p] : [];
  });
}
const batchPaths = ['ot', 'nt', 'quiz', 'pairs', 'match-pairs'].flatMap(dir => {
  try { return jsonFiles(join(root, dir)); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}).sort();
const batches: Batch[] = batchPaths.map(path => ({ file: relative(root, path), records: read(path) }));
const reviewFiles = readdirSync(root).filter(f => /^reviews-.+\.json$/.test(f)).sort();
const reviews = reviewFiles.flatMap(file => {
  const data = read(join(root, file));
  if (!Array.isArray(data)) throw new Error('Invalid review ledger ' + file);
  return data;
});
const legacy = loadLegacyBank();
const result = validateContent(batches, reviews, legacy.questions, legacy.pairs, legacyItems());
if (result.errors.length) throw new Error(JSON.stringify(result.errors, null, 2));
write('reviews.json', [...result.reviews.values()].sort((a, b) => a.id.localeCompare(b.id)));
const flagged = new Set(result.possibleDuplicates.map(d => d.id));
const status = (item: Parameters<typeof effectiveReviewStatus>[0]) => effectiveReviewStatus(item, result, flagged);
const count = (kind: 'quiz' | 'pair', state?: string) => result.entries.filter(({ item }) => item.kind === kind && (!state || status(item) === state)).length;
const archived = readArchives(root);
const plans = read(join(root, 'batch-plans.json')) as Record<string, { owner: string; expected: number }>;
for (const [file, plan] of Object.entries(plans)) {
  if (!batches.some(batch => batch.file === file) || !plan.owner || !Number.isInteger(plan.expected) || plan.expected < 0)
    throw new Error('Invalid batch plan: ' + file);
}
const archivedCount = (kind: 'quiz' | 'pair') => archived.filter(a => a.item.kind === kind).length;
const semanticRejections = archived.filter(a => /repeat|duplicat|same fact/i.test(a.reason ?? a.review?.reason ?? '')).length;
const exactQuiz = new Set(legacy.questions.map(normalize));
const pairKey = (left: string, right: string) => [normalize(left), normalize(right)].sort().join('|');
const exactPairs = new Set(legacy.pairs.map(p => pairKey(p.left, p.right)));
for (const { item } of result.entries) {
  if (item.kind === 'quiz') exactQuiz.add(normalize(item.question));
  else exactPairs.add(pairKey(item.left, item.right));
}
// Count archived wording duplicates against the active and local legacy banks,
// and against earlier archived records. Editorial duplicates are tracked separately.
let exactDuplicatesRemoved = 0;
for (const entry of archived) {
  const item = entry.item as typeof entry.item & { question?: string; left?: string; right?: string };
  const key = item.kind === 'quiz' ? normalize(item.question ?? '') : pairKey(item.left ?? '', item.right ?? '');
  const seen = item.kind === 'quiz' ? exactQuiz : exactPairs;
  if (seen.has(key)) exactDuplicatesRemoved++;
  seen.add(key);
}
const distribution = (field: 'book' | 'difficulty' | 'type') => {
  const counts: Record<string, number> = {};
  for (const { item } of result.entries) {
    const key = field === 'type' ? (item.kind === 'quiz' ? item.type : 'pair') : item[field];
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
};
const batchesProgress = batches.map(({ file }) => {
  const items = result.entries.filter(e => e.file === file).map(e => e.item);
  const rejectedArchive = archived.filter(a => archiveBatch(a.archiveFile, batches.map(b => b.file)) === file).length;
  const approved = items.filter(i => status(i) === 'approved').length;
  const activeRejected = items.filter(i => status(i) === 'rejected').length;
  const rejected = activeRejected + rejectedArchive;
  const pending = items.length - approved - activeRejected;
  const generated = items.length + rejectedArchive;
  return {
    batchId: file.replace(/\.json$/, '').replaceAll('/', '-'),
    file, owner: plans[file]?.owner ?? 'historical-content-team',
    categories: [...new Set(items.map(i => i.category))].sort(),
    expected: plans[file]?.expected ?? null, generated, active: items.length, approved, rejected, pending,
    status: pending ? 'Awaiting Review' : approved ? 'Approved' : 'Rejected',
    imported: 0,
  };
});
const facts: Record<string, { reference: string; usedInQuiz: boolean; usedInPairs: boolean; itemIds: string[] }> = {};
for (const { item } of result.entries) {
  const fact = facts[item.factId] ??= { reference: item.reference, usedInQuiz: false, usedInPairs: false, itemIds: [] };
  if (item.kind === 'quiz') fact.usedInQuiz = true;
  else fact.usedInPairs = true;
  fact.itemIds.push(item.id);
}
write('fact-registry.json', facts);
write('manifest.json', {
  quizTarget: 10000, pairTarget: 10000, suggestedBatchSize: 250,
  quizGenerated: count('quiz') + archivedCount('quiz'), pairsGenerated: count('pair') + archivedCount('pair'),
  quizActive: count('quiz'), pairsActive: count('pair'),
  quizApproved: count('quiz', 'approved'), pairsApproved: count('pair', 'approved'),
  quizRejected: count('quiz', 'rejected') + archivedCount('quiz'), pairsRejected: count('pair', 'rejected') + archivedCount('pair'),
  archivedRejections: archived.length,
  archivedWithoutBatchAttribution: archived.filter(a => !archiveBatch(a.archiveFile, batches.map(b => b.file))).length,
  semanticDuplicatesRemoved: semanticRejections,
  exactDuplicatesRemoved,
  invalidReferenceCorrections: (read(join(root, 'source/reference-corrections.json')) as unknown[]).length,
  invalidReferenceCorrectionsNote: 'Counts recorded corrections only. Earlier corrections were not tracked separately; unsupported citations were archived for revision.',
  sourceLinkCorrections: (read(join(root, 'source/source-corrections.json')) as unknown[]).length,
  byBook: distribution('book'), byDifficulty: distribution('difficulty'), byType: distribution('type'),
  failedProductionImports: 0,
  importedItems: 0, itemsReadyForExport: prepareRows(result).rows.reduce((n, r) => n + r.itemCount, 0),
  duplicateReviewRequired: [...flagged].filter(id => result.reviews.get(id)?.duplicateCheck !== 'duplicate' &&
    (!result.reviews.get(id)?.duplicateCheck || unresolvedSemanticChecks(id, result).length > 0)),
  reviewFiles, batches: batchesProgress,
  notes: ['Counts cover new content only.', 'No production import has been run.', 'Fact IDs require editorial review for semantic equivalence.'],
});
