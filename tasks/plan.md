# Implementation Plan: Bible Quest

## Overview
Bible Quest is a full-stack Bible quiz application built with Next.js, Supabase, and TypeScript. Features include a quiz interface, matching game, 1,000+ question bank, user authentication, and a curated question bank.

## Architecture Decisions
- **Framework**: Next.js 15 (App Router) with TypeScript
- **Database**: Supabase (PostgreSQL) with Row Level Security
- **Authentication**: Supabase Auth (email/password, OAuth)
- **UI**: Tailwind CSS + shadcn/ui components
- **State Management**: React Query (TanStack Query) for server state
- **Deployment**: Vercel (frontend) + Supabase (backend)
- **Question Bank**: Curated 1,000+ questions stored as JSON files
- **Testing**: Vitest + Playwright for E2E
- **CI/CD**: GitHub Actions

## Shared Interfaces (Contract Between Agents)

### Database Schema (Agent 1 - Backend)
```typescript
// Core tables
- users (Supabase Auth extended profile)
- questions (id, category, difficulty, question_text, options, correct_answer, explanation, source)
- quiz_sessions (id, user_id, score, total_questions, completed_at, game_mode)
- matching_game_sessions (id, user_id, score, pairs_matched, time_seconds, completed_at)
- user_stats (user_id, total_quizzes, total_correct, best_streak, xp, level)
- categories (id, name, description, icon)
- question_categories (question_id, category_id) // many-to-many
```

### API Endpoints (Agent 1 - Backend)
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/user/profile
PUT    /api/user/profile

GET    /api/questions?category=&difficulty=&limit=
GET    /api/questions/:id
POST   /api/questions (admin)
PUT    /api/questions/:id (admin)
DELETE /api/questions/:id (admin)

POST   /api/quiz/start
POST   /api/quiz/submit
GET    /api/quiz/history
GET    /api/quiz/stats

POST   /api/matching/start
POST   /api/matching/submit
GET    /api/matching/history

POST   /api/ai/generate-question
POST   /api/ai/explain-answer
```

### Question Bank Format (Agent 3 - Question Bank)
```json
// questions/old-testament.json
// questions/new-testament.json
// questions/characters.json
// questions/events.json
// questions/verses.json
[
  {
    "id": "uuid",
    "category": "old-testament",
    "difficulty": "easy|medium|hard",
    "question": "Who built the ark?",
    "options": ["Noah", "Moses", "Abraham", "David"],
    "correctAnswer": 0,
    "explanation": "Genesis 6:14 - God commanded Noah to build an ark...",
    "reference": "Genesis 6:14",
    "tags": ["genesis", "noah", "ark"]
  }
]
```

### Frontend Components (Agent 2 - Frontend)
```
- Dashboard: User stats, quick play buttons, recent activity
- QuizInterface: Question display, timer, progress, answer selection
- MatchingGame: Grid of cards, flip animation, match detection
- QuestionReview: Post-quiz review with explanations
- Leaderboard: Top scores by category
- Profile: User settings, stats, history
```

## Task List

### Phase 0: Discovery & Setup
- [ ] Task 0.1: Initialize Next.js project with TypeScript, Tailwind, ESLint, Prettier
- [ ] Task 0.2: Set up Supabase project and configure environment variables
- [ ] Task 0.3: Configure GitHub repository and CI/CD pipeline
- [ ] Task 0.4: Set up shared types package for frontend/backend contract

### Phase 1: Backend Foundation (Agent 1)
- [ ] Task 1.1: Create Supabase database schema (migrations)
- [ ] Task 1.2: Configure Supabase Auth and RLS policies
- [ ] Task 1.3: Build API routes for authentication
- [ ] Task 1.4: Build API routes for questions CRUD
- [ ] Task 1.5: Build API routes for quiz sessions
- [ ] Task 1.6: Build API routes for matching game
- [ ] Task 1.7: Build API routes for user stats/leaderboard
- [ ] Task 1.8: Seed database with categories and initial data

### Checkpoint: Backend Foundation
- [ ] All API endpoints return expected responses
- [ ] RLS policies prevent unauthorized access
- [ ] Database migrations apply cleanly

### Phase 2: Question Bank (Agent 3)
- [ ] Task 2.1: Create JSON schema validation for questions
- [ ] Task 2.2: Generate 200+ Old Testament questions
- [ ] Task 2.3: Generate 200+ New Testament questions
- [ ] Task 2.4: Generate 200+ Bible Characters questions
- [ ] Task 2.5: Generate 200+ Bible Events questions
- [ ] Task 2.6: Generate 200+ Bible Verses questions
- [ ] Task 2.7: Validate all questions (unique, accurate, formatted)
- [ ] Task 2.8: Create import script to load questions into Supabase

### Checkpoint: Question Bank
- [ ] 1,000+ unique questions validated
- [ ] Questions import successfully to database
- [ ] Distribution across categories/difficulties verified

### Phase 3: Frontend Core (Agent 2)
- [ ] Task 3.1: Set up Next.js app structure with App Router
- [ ] Task 3.2: Create UI component library (shadcn/ui + custom)
- [ ] Task 3.3: Implement authentication pages (login, register, password reset)
- [ ] Task 3.4: Build Dashboard with user stats and quick actions
- [ ] Task 3.5: Build Quiz Interface (question display, timer, progress)
- [ ] Task 3.6: Build Quiz Results/Review page
- [ ] Task 3.7: Build Matching Game interface
- [ ] Task 3.8: Build Leaderboard page
- [ ] Task 3.9: Build User Profile/Settings page
- [ ] Task 3.10: Implement responsive design (mobile-first)
- [ ] Task 3.11: Add accessibility (WCAG AA) features
- [ ] Task 3.12: Integrate TanStack Query for data fetching

### Checkpoint: Frontend Core
- [ ] All pages render without errors
- [ ] Authentication flow works end-to-end
- [ ] Quiz and matching game playable
- [ ] Responsive on mobile/tablet/desktop
- [ ] Accessibility audit passes

### Phase 4: Integration & Polish
- [ ] Task 4.1: Connect frontend to all backend APIs
- [ ] Task 4.2: Implement real-time features (Supabase Realtime for live leaderboard)
- [ ] Task 4.3: Add error boundaries and loading states
- [ ] Task 4.4: Implement offline support (service worker)
- [ ] Task 4.5: Add analytics/event tracking
- [ ] Task 4.6: Performance optimization (bundle size, images, caching)
- [ ] Task 5.1: Connect frontend to all backend APIs
- [ ] Task 5.2: Implement real-time features (Supabase Realtime for live leaderboard)
- [ ] Task 5.3: Add error boundaries and loading states
- [ ] Task 5.4: Implement offline support (service worker)
- [ ] Task 5.5: Add analytics/event tracking
- [ ] Task 5.6: Performance optimization (bundle size, images, caching)

### Phase 6: QA Review (Agent 5)
- [ ] Task 6.1: Code review - backend (security, performance, patterns)
- [ ] Task 6.2: Code review - frontend (accessibility, patterns, performance)
- [ ] Task 6.3: Run unit tests (target 80% coverage)
- [ ] Task 6.4: Run integration tests
- [ ] Task 6.5: Run E2E tests (critical user flows)
- [ ] Task 6.6: Security audit (OWASP Top 10)
- [ ] Task 6.7: Accessibility audit (WCAG AA)
- [ ] Task 6.8: Performance audit (Core Web Vitals)
- [ ] Task 6.9: Penetration testing basics

### Checkpoint: QA Complete
- [ ] All critical/high issues resolved
- [ ] Test coverage > 80%
- [ ] Security audit clean
- [ ] Accessibility compliance verified
- [ ] Performance budgets met

### Phase 7: Deployment (Agent 6)
- [ ] Task 7.1: Configure Vercel project and environment variables
- [ ] Task 7.2: Configure Supabase production settings
- [ ] Task 7.3: Set up custom domain (if applicable)
- [ ] Task 7.4: Configure monitoring and alerts
- [ ] Task 7.5: Create deployment verification checklist
- [ ] Task 7.6: Deploy to Vercel Preview
- [ ] Task 7.7: Run smoke tests on preview
- [ ] Task 7.8: Prepare production deployment (awaiting user approval)

### Checkpoint: Deployment Ready
- [ ] Preview deployment functional
- [ ] All smoke tests pass
- [ ] Monitoring configured
- [ ] Rollback plan documented

## Risks and Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| 1,000+ question generation quality | High | Curated human validation pipeline |
| Supabase RLS complexity | Medium | Thorough testing, policy-as-code |
| Question bank maintenance | Medium | Automated validation, versioning |
| Mobile quiz UX | High | Mobile-first design, extensive device testing |
| Real-time sync conflicts | Low | Optimistic updates, conflict resolution |

## Open Questions
- [ ] Preferred Bible translation for references (KJV, NIV, ESV)?
- [ ] Target age group (affects UI complexity)?
- [ ] Multiplayer/matchmaking scope?
- [ ] Offline-first requirement level?
- [ ] Admin panel needed for content management?