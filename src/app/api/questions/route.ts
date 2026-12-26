import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/supabase/server';

// Query schema for filtering questions
const questionsQuerySchema = z.object({
  testament: z.enum(['old', 'new']).optional(),
  book: z.string().optional(),
  topic: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  type: z.enum(['multiple_choice', 'true_false', 'match_pairs', 'fill_blank']).optional(),
  reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']).optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
  offset: z.coerce.number().min(0).default(0),
  random: z.coerce.boolean().default(false),
});

// Admin-only question creation schema
const createQuestionSchema = z.object({
  type: z.enum(['multiple_choice', 'true_false', 'match_pairs', 'fill_blank']),
  testament: z.enum(['old', 'new']),
  book: z.string().min(1).max(100),
  topic: z.string().min(1).max(100),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  question: z.string().min(10).max(1000),
  options: z.array(z.object({
    id: z.string().min(1),
    text: z.string().min(1).max(500),
  })).min(2).max(6).optional(),
  correctOptionId: z.string().optional(),
  matchPairs: z.array(z.object({
    left: z.string().min(1).max(200),
    right: z.string().min(1).max(200),
  })).min(3).max(10).optional(),
  fillBlankOptions: z.array(z.string()).min(2).max(6).optional(),
  correctFillBlankIndex: z.number().int().min(0).optional(),
  explanation: z.string().min(20).max(2000),
  scriptureReference: z.string().min(3).max(100),
  translation: z.string().max(50).optional(),
  reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']).default('pending'),
  tags: z.array(z.string().max(50)).max(10).default([]),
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

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const query = questionsQuerySchema.parse(Object.fromEntries(searchParams));

    const supabase = createAdminSupabaseClient();

    // Build query
    let queryBuilder = supabase
      .from('questions')
      .select('*', { count: 'exact' })
      .eq('review_status', 'approved'); // Only show approved questions to regular users

    // Apply filters
    if (query.testament) queryBuilder = queryBuilder.eq('testament', query.testament);
    if (query.book) queryBuilder = queryBuilder.eq('book', query.book);
    if (query.topic) queryBuilder = queryBuilder.eq('topic', query.topic);
    if (query.difficulty) queryBuilder = queryBuilder.eq('difficulty', query.difficulty);
    if (query.type) queryBuilder = queryBuilder.eq('type', query.type);

    // Handle random vs paginated
    if (query.random) {
      // For random, we'll fetch a larger set and shuffle client-side
      // In production, you might want to use PostgreSQL's TABLESAMPLE or similar
      queryBuilder = queryBuilder.limit(query.limit * 5);
    } else {
      queryBuilder = queryBuilder
        .range(query.offset, query.offset + query.limit - 1)
        .order('created_at', { ascending: false });
    }

    const { data: questions, error, count } = await queryBuilder;

    if (error) {
      console.error('Questions fetch error:', error);
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to fetch questions',
          },
        },
        { status: 500 }
      );
    }

    let resultQuestions = questions || [];

    // If random, shuffle and limit
    if (query.random && resultQuestions.length > query.limit) {
      resultQuestions = resultQuestions
        .sort(() => Math.random() - 0.5)
        .slice(0, query.limit);
    }

    // Transform for client
    const transformedQuestions = resultQuestions.map(q => ({
      id: q.id,
      type: q.type,
      testament: q.testament,
      book: q.book,
      topic: q.topic,
      difficulty: q.difficulty,
      question: q.question_text,
      options: q.options,
      correctOptionId: q.correct_option_id,
      matchPairs: q.match_pairs,
      fillBlankOptions: q.fill_blank_options,
      correctFillBlankIndex: q.correct_fill_blank_index,
      explanation: q.explanation,
      scriptureReference: q.scripture_reference,
      translation: q.translation,
      tags: q.tags,
    }));

    return NextResponse.json({
      success: true,
      data: transformedQuestions,
      meta: {
        total: count || 0,
        limit: query.limit,
        offset: query.offset,
        hasMore: query.offset + query.limit < (count || 0),
      },
    });
  } catch (error) {
    if (error instanceof Error && ['UNAUTHORIZED', 'FORBIDDEN: Admin access required'].includes(error.message)) return NextResponse.json({ success: false, error: { code: 'FORBIDDEN', message: 'Admin access required' } }, { status: 403 });
    console.error('Get questions error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid query parameters',
            details: error.flatten().fieldErrors,
          },
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'An unexpected error occurred',
        },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Require admin
    await requireAdmin();

    const body = await request.json();
    const validation = createQuestionSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid question data',
            details: validation.error.flatten().fieldErrors,
          },
        },
        { status: 400 }
      );
    }

    const q = validation.data;
    const supabase = createAdminSupabaseClient();

    const { data: question, error } = await supabase
      .from('questions')
      .insert({
        type: q.type,
        testament: q.testament,
        book: q.book,
        topic: q.topic,
        difficulty: q.difficulty,
        question_text: q.question,
        options: q.options,
        correct_option_id: q.correctOptionId,
        match_pairs: q.matchPairs,
        fill_blank_options: q.fillBlankOptions,
        correct_fill_blank_index: q.correctFillBlankIndex,
        explanation: q.explanation,
        scripture_reference: q.scriptureReference,
        translation: q.translation,
        review_status: q.reviewStatus,
        tags: q.tags,
      })
      .select()
      .single();

    if (error) {
      console.error('Question creation error:', error);
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'DATABASE_ERROR',
            message: 'Failed to create question',
          },
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: question.id,
        type: question.type,
        testament: question.testament,
        book: question.book,
        topic: question.topic,
        difficulty: question.difficulty,
        question: question.question_text,
        options: question.options,
        correctOptionId: question.correct_option_id,
        matchPairs: question.match_pairs,
        fillBlankOptions: question.fill_blank_options,
        correctFillBlankIndex: question.correct_fill_blank_index,
        explanation: question.explanation,
        scriptureReference: question.scripture_reference,
        translation: question.translation,
        reviewStatus: question.review_status,
        tags: question.tags,
      },
    });
  } catch (error) {
    console.error('Create question error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid question data',
            details: error.flatten().fieldErrors,
          },
        },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === 'FORBIDDEN: Admin access required') {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Admin access required',
          },
        },
        { status: 403 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'An unexpected error occurred',
        },
      },
      { status: 500 }
    );
  }
}