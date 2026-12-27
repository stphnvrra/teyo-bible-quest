import { describe, expect, it } from 'vitest';
import { findSemanticCandidates, type CandidateItem } from '../../scripts/content/semantic-candidates';

const item = (id: string, reference: string, prompt: string, answer: string, legacy = false): CandidateItem =>
  ({ id, reference, prompt, answer, kind: 'quiz', legacy });

describe('semantic review candidates', () => {
  it('flags a shared answer in overlapping passages for review', () => {
    const candidates = findSemanticCandidates([
      item('legacy', 'John 2:1-11', 'Where was the wedding?', 'Cana', true),
      item('new', 'John 2:1-3', 'Name the town of the wedding.', 'The Cana'),
    ]);
    expect(candidates).toMatchObject([{ id: 'new', otherId: 'legacy' }]);
  });
  it('ignores separate passages and legacy-only comparisons', () => {
    expect(findSemanticCandidates([
      item('a', 'John 2:1', 'First?', 'Cana', true),
      item('b', 'John 2:1', 'Second?', 'Cana', true),
      item('c', 'John 4:1', 'Third?', 'Cana'),
      item('d', 'John 2:8', 'Fourth?', 'Cana'),
    ])).toHaveLength(0);
  });
  it('flags parallel accounts with similar prompts and the same answer', () => {
    const candidates = findSemanticCandidates([
      item('first', 'Matthew 8:5', 'Who asked Jesus to heal the centurion’s servant?', 'The centurion'),
      item('second', 'Luke 7:2', 'Who asked Jesus to heal the centurion’s servant?', 'Centurion'),
    ]);
    expect(candidates).toMatchObject([{ id: 'second', otherId: 'first', reason: 'Similar prompt and answer in another passage' }]);
  });
  it('flags identical matching prompts with conflicting answers across passages', () => {
    const first: CandidateItem = { ...item('a', 'John 2:1', 'The prayer of Paul', 'For an open door'), kind: 'pair' };
    const second: CandidateItem = { ...item('b', 'Romans 1:9', 'Prayer of Paul', 'For the Romans'), kind: 'pair' };
    expect(findSemanticCandidates([first, second])).toMatchObject([
      { id: 'b', otherId: 'a', reason: 'Identical matching prompt has different answers' },
    ]);
  });
  it('checks multiple references and chapter ranges without duplicate leads', () => {
    const candidates = findSemanticCandidates([
      item('legacy', 'John 2:10-3:2; Jude 9', 'An earlier prompt', 'Cana', true),
      item('new', 'John 3:1-2; Jude 9', 'Another prompt', 'Cana'),
    ]);
    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({ id: 'new', otherId: 'legacy' });
  });
});
