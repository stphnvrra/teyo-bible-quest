/**
 * Bible Quest - Question Bank Validator
 * 
 * Validates all question JSON files against the schema.
 * Run with: npx tsx scripts/validate-questions.ts
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';
import { z } from 'zod';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PROJECT_ROOT = join(__dirname, '..');
const QUESTIONS_DIR = join(PROJECT_ROOT, 'data', 'questions');

// ============================================
// VALIDATION SCHEMAS
// ============================================

const questionOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1).max(500),
});

const matchPairSchema = z.object({
  left: z.string().min(1).max(200),
  right: z.string().min(1).max(200),
});

const questionSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['multiple_choice', 'true_false', 'match_pairs', 'fill_blank']),
  testament: z.enum(['old', 'new']),
  book: z.string().min(1).max(100),
  topic: z.string().min(1).max(100),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  question: z.string().min(10).max(1000),
  options: z.array(questionOptionSchema).min(2).max(6).optional(),
  correctOptionId: z.string().optional(),
  matchPairs: z.array(matchPairSchema).min(3).max(10).optional(),
  fillBlankOptions: z.array(z.string()).min(2).max(6).optional(),
  correctFillBlankIndex: z.number().int().min(0).optional(),
  explanation: z.string().min(20).max(2000),
  scriptureReference: z.string().min(3).max(100),
  translation: z.string().max(50).optional(),
  reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']),
  tags: z.array(z.string().max(50)).max(10),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
}).refine((q) => {
  if (q.type === 'multiple_choice' || q.type === 'true_false') {
    return q.options && q.options.length >= 2 && q.correctOptionId && q.options.some(o => o.id === q.correctOptionId);
  }
  if (q.type === 'match_pairs') {
    return q.matchPairs && q.matchPairs.length >= 3;
  }
  if (q.type === 'fill_blank') {
    return q.fillBlankOptions && q.fillBlankOptions.length >= 2 && q.correctFillBlankIndex !== undefined;
  }
  return true;
}, {
  message: 'Question format invalid for its type',
});

type Question = z.infer<typeof questionSchema>;

// ============================================
// VALIDATION LOGIC
// ============================================

interface ValidationResult {
  file: string;
  valid: boolean;
  errors: string[];
  questions: Question[];
  stats: {
    total: number;
    approved: number;
    byType: Record<string, number>;
    byDifficulty: Record<string, number>;
    byTestament: Record<string, number>;
    byTopic: Record<string, number>;
  };
}

function validateFile(filePath: string): ValidationResult {
  const fileName = filePath.split('/').pop() || '';
  const content = readFileSync(filePath, 'utf-8');
  
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch (e) {
    return {
      file: fileName,
      valid: false,
      errors: [`Invalid JSON: ${(e as Error).message}`],
      questions: [],
      stats: { total: 0, approved: 0, byType: {}, byDifficulty: {}, byTestament: {}, byTopic: {} },
    };
  }

  if (!Array.isArray(data)) {
    return {
      file: fileName,
      valid: false,
      errors: ['Root must be an array of questions'],
      questions: [],
      stats: { total: 0, approved: 0, byType: {}, byDifficulty: {}, byTestament: {}, byTopic: {} },
    };
  }

  const errors: string[] = [];
  const validQuestions: Question[] = [];
  const seenIds = new Set<string>();
  const stats = {
    total: 0,
    approved: 0,
    byType: {} as Record<string, number>,
    byDifficulty: {} as Record<string, number>,
    byTestament: {} as Record<string, number>,
    byTopic: {} as Record<string, number>,
  };

  data.forEach((item, index) => {
    stats.total++;
    const result = questionSchema.safeParse(item);
    
    if (!result.success) {
      const zodError = result.error;
      if (zodError && zodError.errors && Array.isArray(zodError.errors)) {
        const errorMessages = zodError.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('; ');
        errors.push(`Question ${index} (${item.id || 'no-id'}): ${errorMessages}`);
      } else {
        errors.push(`Question ${index} (${item.id || 'no-id'}): Validation failed`);
      }
      return;
    }

    const question = result.data;

    // Check for duplicate IDs
    if (seenIds.has(question.id)) {
      errors.push(`Question ${index}: Duplicate ID "${question.id}"`);
      return;
    }
    seenIds.add(question.id);

    // Check for duplicate option text within question
    if (question.options) {
      const optionTexts = question.options.map(o => o.text.toLowerCase());
      const uniqueTexts = new Set(optionTexts);
      if (uniqueTexts.size !== optionTexts.length) {
        errors.push(`Question ${question.id}: Duplicate option text`);
        return;
      }
    }

    // Check correctOptionId exists in options
    if (question.correctOptionId && question.options) {
      if (!question.options.some(o => o.id === question.correctOptionId)) {
        errors.push(`Question ${question.id}: correctOptionId not found in options`);
        return;
      }
    }

    // Update stats
    stats.byType[question.type] = (stats.byType[question.type] || 0) + 1;
    stats.byDifficulty[question.difficulty] = (stats.byDifficulty[question.difficulty] || 0) + 1;
    stats.byTestament[question.testament] = (stats.byTestament[question.testament] || 0) + 1;
    stats.byTopic[question.topic] = (stats.byTopic[question.topic] || 0) + 1;
    if (question.reviewStatus === 'approved') stats.approved++;

    validQuestions.push(question);
  });

  return {
    file: fileName,
    valid: errors.length === 0,
    errors,
    questions: validQuestions,
    stats,
  };
}

function findQuestionFiles(dir: string): string[] {
  const files: string[] = [];
  
  function walk(currentDir: string) {
    const entries = readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (extname(entry.name) === '.json') {
        files.push(fullPath);
      }
    }
  }
  
  walk(dir);
  return files;
}

// ============================================
// MAIN VALIDATION
// ============================================

function main() {
  console.log('🔍 Validating Bible Quest Question Bank...\n');
  
  const files = findQuestionFiles(QUESTIONS_DIR);
  
  if (files.length === 0) {
    console.log('❌ No question files found in data/questions/');
    process.exit(1);
  }

  console.log(`📁 Found ${files.length} question file(s)\n`);

  let allValid = true;
  let totalQuestions = 0;
  let totalApproved = 0;
  const allErrors: string[] = [];
  const aggregateStats = {
    byType: {} as Record<string, number>,
    byDifficulty: {} as Record<string, number>,
    byTestament: {} as Record<string, number>,
    byTopic: {} as Record<string, number>,
  };

  for (const file of files) {
    const result = validateFile(file);
    
    if (result.valid) {
      console.log(`✅ ${result.file} - ${result.questions.length} questions valid`);
    } else {
      console.log(`❌ ${result.file} - ${result.errors.length} error(s)`);
      result.errors.forEach(e => console.log(`   - ${e}`));
      allValid = false;
    }
    
    allErrors.push(...result.errors.map(e => `${result.file}: ${e}`));
    totalQuestions += result.stats.total;
    totalApproved += result.stats.approved;

    // Aggregate stats
    for (const [key, value] of Object.entries(result.stats.byType)) {
      aggregateStats.byType[key] = (aggregateStats.byType[key] || 0) + value;
    }
    for (const [key, value] of Object.entries(result.stats.byDifficulty)) {
      aggregateStats.byDifficulty[key] = (aggregateStats.byDifficulty[key] || 0) + value;
    }
    for (const [key, value] of Object.entries(result.stats.byTestament)) {
      aggregateStats.byTestament[key] = (aggregateStats.byTestament[key] || 0) + value;
    }
    for (const [key, value] of Object.entries(result.stats.byTopic)) {
      aggregateStats.byTopic[key] = (aggregateStats.byTopic[key] || 0) + value;
    }
  }

  console.log('\n📊 Validation Summary:');
  console.log(`   Total Questions: ${totalQuestions}`);
  console.log(`   Approved: ${totalApproved}`);
  console.log(`   Files Valid: ${allValid ? 'YES' : 'NO'}`);

  console.log('\n📈 Distribution:');
  console.log('   By Type:', aggregateStats.byType);
  console.log('   By Difficulty:', aggregateStats.byDifficulty);
  console.log('   By Testament:', aggregateStats.byTestament);
  console.log('   By Topic:', Object.fromEntries(
    Object.entries(aggregateStats.byTopic).sort((a, b) => b[1] - a[1]).slice(0, 15)
  ));

  // Check minimum requirements
  console.log('\n✅ Requirements Check:');
  const minQuestions = 1000;
  console.log(`   Minimum 1,000 questions: ${totalQuestions >= minQuestions ? 'PASS' : 'FAIL'} (${totalQuestions}/${minQuestions})`);
  console.log(`   Has approved questions: ${totalApproved > 0 ? 'PASS' : 'FAIL'} (${totalApproved})`);
  console.log(`   Has Old Testament: ${aggregateStats.byTestament.old > 0 ? 'PASS' : 'FAIL'}`);
  console.log(`   Has New Testament: ${aggregateStats.byTestament.new > 0 ? 'PASS' : 'FAIL'}`);
  console.log(`   Has easy difficulty: ${aggregateStats.byDifficulty.easy > 0 ? 'PASS' : 'FAIL'}`);
  console.log(`   Has medium difficulty: ${aggregateStats.byDifficulty.medium > 0 ? 'PASS' : 'FAIL'}`);
  console.log(`   Has hard difficulty: ${aggregateStats.byDifficulty.hard > 0 ? 'PASS' : 'FAIL'}`);
  console.log(`   Has multiple_choice: ${aggregateStats.byType.multiple_choice > 0 ? 'PASS' : 'FAIL'}`);
  console.log(`   Has true_false: ${aggregateStats.byType.true_false > 0 ? 'PASS' : 'FAIL'}`);
  console.log(`   Has match_pairs: ${aggregateStats.byType.match_pairs > 0 ? 'PASS' : 'FAIL'}`);
  console.log(`   Has fill_blank: ${aggregateStats.byType.fill_blank > 0 ? 'PASS' : 'FAIL'}`);

  if (!allValid || totalQuestions < minQuestions || totalApproved === 0) {
    console.log('\n❌ Validation FAILED');
    process.exit(1);
  }

  console.log('\n✅ Validation PASSED');
}

main();