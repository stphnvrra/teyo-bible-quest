# Bible Quest

A gamified Bible knowledge and Scripture learning web app built with Next.js, Supabase, and TypeScript.

## Features

- **1,000+ Curated Questions** - Across Old Testament, New Testament, characters, events, verses, and parables
- **Multiple Game Modes** - Multiple choice, true/false, match pairs, fill-in-the-blank
- **Daily Challenges** - New curated questions every day
- **Practice Mistakes** - Review and learn from incorrect answers
- **Gamification** - XP, levels, streaks, achievements, and leaderboards
- **Progress Tracking** - Detailed statistics and accuracy metrics
- **Mobile-First Design** - Responsive, accessible, dark theme
- **Secure Authentication** - Username/password with Supabase Auth

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth with cookie-based SSR
- **State Management**: TanStack Query (React Query)
- **Testing**: Vitest (unit), Playwright (E2E)
- **Deployment**: Vercel

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account
- Vercel account (for deployment)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd bible-quest
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your Supabase credentials:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

4. Set up the database:
```bash
# Run migrations in Supabase SQL editor
# Copy contents of supabase/migrations/*.sql
```

5. Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   │   ├── auth/          # Authentication endpoints
│   │   ├── quiz/          # Quiz game endpoints
│   │   ├── matching/      # Matching game endpoints
│   │   ├── questions/     # Questions CRUD
│   │   ├── user/          # User profile, history, stats
│   │   └── leaderboard/   # Leaderboard endpoints
│   ├── dashboard/         # User dashboard
│   ├── quiz/              # Quiz game page
│   ├── matching/          # Matching game page
│   ├── history/           # History page
│   ├── settings/          # Settings page
│   ├── login/             # Login page
│   ├── register/          # Registration page
│   └── layout.tsx         # Root layout
├── components/
│   ├── ui/               # Reusable UI components
│   ├── providers/        # React context providers
│   └── game/             # Game-specific components
├── lib/
│   ├── supabase/         # Supabase client utilities
│   ├── api/              # API client functions
│   └── utils.ts          # Utility functions
├── hooks/                # Custom React hooks
├── types/                # TypeScript type definitions
└── styles/               # Global styles
supabase/
├── migrations/           # Database migrations
└── seed/                # Seed data
data/
└── questions/           # Question bank JSON files
scripts/
├── validate-questions.ts # Question validation script
└── generate-questions.ts # Question generation script
```

## Question Bank

Questions are stored as JSON files in `data/questions/`:
- `old-testament.json` - Old Testament questions
- `new-testament.json` - New Testament questions
- `characters.json` - Bible character questions
- `events.json` - Key biblical events
- `verses.json` - Scripture verse questions
- `parables.json` - Parable questions

### Question Format

```json
{
  "id": "uuid",
  "type": "multiple_choice",
  "testament": "old",
  "book": "Genesis",
  "topic": "creation",
  "difficulty": "easy",
  "question": "On which day did God create the sun, moon, and stars?",
  "options": [
    { "id": "a", "text": "Day 1" },
    { "id": "b", "text": "Day 2" },
    { "id": "c", "text": "Day 3" },
    { "id": "d", "text": "Day 4" }
  ],
  "correctOptionId": "d",
  "explanation": "Genesis 1:14-19 describes God creating...",
  "scriptureReference": "Genesis 1:14-19",
  "translation": "NIV",
  "reviewStatus": "approved",
  "tags": ["creation", "genesis", "day4"],
  "createdAt": "2026-12-15T00:00:00.000Z",
  "updatedAt": "2026-12-15T00:00:00.000Z"
}
```

### Validating Questions

```bash
npm run validate-questions
```

## Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript type checking
npm run test         # Run unit tests
npm run test:e2e     # Run E2E tests
npm run validate-questions  # Validate question bank
npm run generate-questions  # Generate additional questions
```

## Database Schema

Key tables:
- `profiles` - User profiles (extends Supabase Auth)
- `questions` - Bible questions with metadata
- `quiz_sessions` - Quiz game sessions
- `user_answers` - Individual question answers
- `user_stats` - Aggregated user statistics
- `achievements` - Achievement definitions
- `user_achievements` - User-achievement relationships
- `daily_challenges` - Daily challenge configurations
- `daily_challenge_completions` - User daily challenge completions
- `matching_sessions` - Matching game sessions

## Row Level Security (RLS)

All user-owned tables have RLS policies ensuring:
- Users can only read/write their own data
- Admins can manage all content
- Approved questions are publicly readable

## Deployment

### Vercel

1. Connect your repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy!

### Supabase

1. Create a new Supabase project
2. Run migrations in SQL editor
3. Configure Auth settings (enable email/password)
4. Set up RLS policies

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and validation
5. Submit a pull request

## Question Guidelines

When adding questions:
- Ensure biblical accuracy
- Provide clear explanations with scripture references
- Use appropriate difficulty levels
- Avoid doctrinal controversy
- Include proper scripture references
- Tag appropriately for categorization

## License

MIT License - see LICENSE file for details.

## Acknowledgments

- Bible texts from public domain translations
- Supabase for backend infrastructure
- Vercel for hosting
- Next.js team for the framework