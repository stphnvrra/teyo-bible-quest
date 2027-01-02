import React from 'react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render as renderWithTestingLibrary, screen, waitFor } from '@testing-library/react';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import QuizPage from '@/app/quiz/page';
import MatchingPage from '@/app/matching/page';

function render(ui: React.ReactElement) {
  return renderWithTestingLibrary(ui, { wrapper: ToastProvider });
}

const mocks = vi.hoisted(() => ({
  invalidate: vi.fn(),
  audio: {
    playClick: vi.fn(), playCorrect: vi.fn(), playIncorrect: vi.fn(), playXP: vi.fn(),
    playCompletion: vi.fn(), playMatch: vi.fn(), playMismatch: vi.fn(),
  },
}));

vi.mock('@/components/providers/MotionProvider', () => ({ useMotion: () => ({ disabled: true }) }));
vi.mock('@/components/providers/AuthProvider', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
}));
vi.mock('@/hooks/use-game-audio', () => ({ useGameAudio: () => mocks.audio }));
vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => React.createElement('img', { ...props, alt: props.alt ?? '' }),
}));

function response(data: unknown, ok = true) {
  return Promise.resolve({ ok, json: async () => ok ? { success: true, data } : { success: false, error: { message: 'Try again later' } } });
}

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('quiz player', () => {
  it('offers a new round and home for a finished saved attempt', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: false, json: async () => ({
      success: false, error: { code: 'ROUND_FINISHED', message: 'This game has already finished.' },
    }) })));
    render(<QuizPage />);
    expect(await screen.findByRole('heading', { name: 'Round ended' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start a new round' })).toHaveAttribute('href', '/quiz?mode=quiz');
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/dashboard');
    expect(screen.queryByRole('link', { name: 'Back to dashboard' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('keeps retry available for a temporary loading failure', async () => {
    vi.stubGlobal('fetch', vi.fn(() => response(null, false)));
    render(<QuizPage />);
    expect(await screen.findByRole('heading', { name: 'Quiz unavailable' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
  it('keeps an answer retryable after a network error and completes with server feedback', async () => {
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => response({
        sessionId: 'quiz-1', totalQuestions: 1,
        questions: [{ id: 'q1', type: 'multiple_choice', question: 'Who built the ark?',
          options: [{ id: 'a', text: 'Noah' }, { id: 'b', text: 'Moses' }] }],
      }))
      .mockImplementationOnce(() => response(null, false))
      .mockImplementationOnce(() => response({ isCorrect: true, correctAnswerId: 'a', explanation: 'Noah built the ark.', scriptureReference: 'Genesis 6', xpEarned: 10 }))
      .mockImplementationOnce(() => response({ correctAnswers: 1, totalQuestions: 1, xpEarned: 60 }));
    vi.stubGlobal('fetch', fetchMock);
    render(<React.StrictMode><QuizPage /></React.StrictMode>);

    expect(await screen.findByRole('heading', { name: 'Who built the ark?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Noah/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again later');
    fireEvent.click(screen.getByRole('button', { name: 'Retry saving answer' }));
    expect(await screen.findByRole('heading', { name: 'Correct!' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Moses/ })).toBeDisabled();
    const finish = screen.getByRole('button', { name: 'Finish Quiz' });
    expect(finish).toBeDisabled();
    expect(finish.parentElement?.children).toHaveLength(1);
    await waitFor(() => expect(finish).toBeEnabled(), { timeout: 4000 });
    fireEvent.click(finish);
    expect(await screen.findByRole('heading', { name: 'Quiz complete!' })).toBeInTheDocument();
    expect(screen.getByText('+60')).toBeInTheDocument();
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ['history'] });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  }, 12000);

  it('restores saved feedback before the next question without replaying XP', async () => {
    vi.mocked(window.sessionStorage.getItem).mockReturnValueOnce('q1');
    const fetchMock = vi.fn(() => response({
      kind: 'quiz', sessionId: 'saved', level: 2, totalXp: 120, totalQuestions: 2,
      questions: [
        { id: 'q1', type: 'true_false', question: 'First?', options: [{ id: 'a', text: 'True' }] },
        { id: 'q2', type: 'true_false', question: 'Second?', options: [{ id: 'b', text: 'False' }] },
      ],
      savedAnswers: { q1: { selected: 'a', feedback: { isCorrect: true, correctAnswerId: 'a', xpEarned: 0, totalXp: 120 } } },
    }));
    vi.stubGlobal('fetch', fetchMock);
    render(<QuizPage />);
    expect(await screen.findByRole('heading', { name: 'First?' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Correct!' })).toBeInTheDocument();
    expect(screen.getByLabelText('120 XP')).toBeInTheDocument();
    expect(mocks.audio.playXP).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const next = screen.getByTestId('quiz-next');
    await waitFor(() => expect(next).toBeEnabled(), { timeout: 4000 });
    fireEvent.click(next);
    expect(screen.getByRole('heading', { name: 'Second?' })).toBeInTheDocument();
    expect(window.sessionStorage.removeItem).toHaveBeenCalledWith('quest:pending-feedback:saved');
  }, 8000);

  it('asks before leaving an active round and lets the player keep playing', async () => {
    const show = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
    const close = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true, value(this: HTMLDialogElement) { this.open = true; },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true, value(this: HTMLDialogElement) { this.open = false; },
    });
    vi.stubGlobal('fetch', vi.fn(() => response({
      sessionId: 'quiz-1', totalQuestions: 1,
      questions: [{ id: 'q1', type: 'true_false', question: 'Is this true?', options: [{ id: 'a', text: 'True' }] }],
    })));
    try {
      render(<QuizPage />);
      await screen.findByRole('heading', { name: 'Is this true?' });
      fireEvent.click(screen.getByRole('link', { name: 'Back to dashboard' }));
      expect(screen.getByRole('dialog', { name: 'Save and exit?' })).toBeInTheDocument();
      expect(screen.getByRole('dialog')).toHaveAccessibleDescription('Confirmed progress is saved and can be resumed anytime.');
      expect(screen.queryByText(/Bible Trivia · Level/)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Keep playing' })).toHaveFocus();
      fireEvent.click(screen.getByRole('button', { name: 'Keep playing' }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Is this true?' })).toBeInTheDocument();
    } finally {
      if (show) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', show);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
      if (close) Object.defineProperty(HTMLDialogElement.prototype, 'close', close);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    }
  });
});

describe('matching player', () => {
  it('restores matched pairs in the saved board order', async () => {
    vi.stubGlobal('fetch', vi.fn(() => response({
      kind: 'matching', sessionId: 'saved', level: 2, totalXp: 30, session: { totalPairs: 3 },
      leftItems: [{ id: 'l1', text: 'Noah' }, { id: 'l2', text: 'Moses' }, { id: 'l3', text: 'David' }],
      rightItems: [{ id: 'r2', text: 'Exodus' }, { id: 'r1', text: 'Ark' }, { id: 'r3', text: 'Goliath' }],
      matches: { l1: 'r1' },
    })));
    render(<MatchingPage />);
    expect(await screen.findByRole('heading', { name: 'Connect the related items' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Noah/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Ark/ })).toBeDisabled();
    expect(screen.getAllByTestId('match-right')[0]).toHaveTextContent('Exodus');
    expect(mocks.audio.playXP).not.toHaveBeenCalled();
  });

  it('supports selecting either column first, mismatches and completion', async () => {
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => response({
        sessionId: 'match-1', session: { totalPairs: 3 },
        leftItems: [{ id: 'l1', text: 'Noah' }, { id: 'l2', text: 'Moses' }, { id: 'l3', text: 'David' }],
        rightItems: [{ id: 'r1', text: 'Ark' }, { id: 'r2', text: 'Exodus' }, { id: 'r3', text: 'Goliath' }],
      }))
      .mockImplementationOnce(() => response({ matched: false }))
      .mockImplementationOnce(() => response({ matched: true, xpEarned: 10, explanation: 'Noah built an ark.', reference: 'Genesis 6:14' }))
      .mockImplementationOnce(() => response({ matched: true, xpEarned: 10 }))
      .mockImplementationOnce(() => response({ matched: true, xpEarned: 10 }))
      .mockImplementationOnce(() => response({ score: 100, pairsMatched: 3, totalPairs: 3, xpEarned: 80 }));
    vi.stubGlobal('fetch', fetchMock);
    render(<React.StrictMode><MatchingPage /></React.StrictMode>);
    expect(await screen.findByRole('heading', { name: 'Connect the related items' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Exodus' }));
    fireEvent.click(screen.getByRole('button', { name: 'Noah' }));
    expect((await screen.findByText(/Not quite. Try another pair/)).closest('[role="status"]')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ark' }));
    fireEvent.click(screen.getByRole('button', { name: 'Noah' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Noah/ })).toBeDisabled());
    expect(await screen.findByText('Noah built an ark.')).toBeInTheDocument();
    expect(screen.getByText('Genesis 6:14')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Moses' }));
    fireEvent.click(screen.getByRole('button', { name: 'Exodus' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Moses/ })).toBeDisabled());
    fireEvent.click(screen.getByRole('button', { name: 'David' }));
    fireEvent.click(screen.getByRole('button', { name: 'Goliath' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Finish game' }));
    expect(await screen.findByRole('heading', { name: 'Pairs complete!' })).toBeInTheDocument();
    expect(screen.getByText('3/3')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });
});
