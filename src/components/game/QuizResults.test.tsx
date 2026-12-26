import React from 'react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { displayQuestion, QuizResults } from './QuizResults';

const questions = [
  { id: 'one', question: 'True or False (Study #31, Ch. 5): Is this true?', correct: false, selected: 'False', correctAnswer: 'True', explanation: 'An explanation.', reference: 'Lamentations 5' },
  { id: 'two', question: 'Who built the ark?', correct: true, selected: 'Noah', correctAnswer: 'Noah', reference: 'Genesis 6' },
];
afterEach(cleanup);
describe('quiz results', () => {
  it('removes internal study identifiers while retaining meaningful chapters', () => {
    expect(displayQuestion('In 1 Chronicles (Chapter 1, Study #101), what happened?')).toBe('In 1 Chronicles (Chapter 1), what happened?');
    expect(displayQuestion(questions[0].question)).toBe('True or False: Is this true?');
  });
  it('keeps review collapsed until requested and filters individual answers', () => {
    const replay = vi.fn();
    render(<QuizResults result={{ correctAnswers: 1, totalQuestions: 2, xpEarned: 10, passed: false }} level={1} mode="quiz" title="Bible Trivia" questions={questions} onReplay={replay} />);
    expect(screen.getByRole('heading', { name: 'Practice Complete' })).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('80% required to unlock Level 2')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Answer Review' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Review Answers' }));
    fireEvent.click(screen.getByRole('button', { name: 'Incorrect (1)' }));
    expect(screen.queryByText('Who built the ark?')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /01 · Incorrect/ }));
    expect(screen.getByText('Lamentations 5')).toBeVisible();
    expect(screen.getByText('False')).toBeVisible();
    expect(screen.getByText('True')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /01 · Incorrect/ }));
    expect(screen.getByRole('button', { name: /01 · Incorrect/ })).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(screen.getByRole('button', { name: /Retry Level 1/ }));
    expect(replay).toHaveBeenCalledOnce();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/dashboard');
  });
  it('uses the saved next level and awarded XP for a passing result', () => {
    render(<QuizResults result={{ correctAnswers: 2, totalQuestions: 2, xpEarned: 70, achievementXp: 20, passed: true, nextLevel: 2 }} level={1} mode="quiz" title="Bible Trivia" questions={questions} onReplay={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Level 1 Complete' })).toBeInTheDocument();
    expect(screen.getByText('+90')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Continue to Level 2/ })).toHaveAttribute('href', '/quiz?mode=quiz&level=2');
    expect(screen.queryByText(/Level 2 locked/)).not.toBeInTheDocument();
  });
  it('does not invent missing answers or offer a second daily attempt', () => {
    render(<QuizResults result={{ correctAnswers: 0, totalQuestions: 1, xpEarned: 0, passed: false }} level={1} mode="daily_challenge" title="Daily Challenge" questions={[{id:'x', question:'A question'}]} onReplay={vi.fn()} />);
    expect(screen.getByRole('link', { name: /View daily challenge/ })).toHaveAttribute('href', '/daily');
    fireEvent.click(screen.getByRole('button', { name: /Review Answers/i }));
    fireEvent.click(screen.getByRole('button', { name: /01 · Unrecorded/i }));
    expect(screen.queryByText('Your answer')).not.toBeInTheDocument();
    expect(screen.getByText(/Unrecorded/)).toBeInTheDocument();
  });
});
