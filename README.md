# Peak Web

The Peak iOS app as a mobile-optimized Next.js web app: same screens, same
MongoDB database, same Google account. One project: the REST API lives in
`src/app/api` (Next.js Route Handlers), auth is NextAuth (Google).

## Setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill it in:
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: Google OAuth client. Add
     `http://localhost:3000/api/auth/callback/google` (and your production
     URL) as an Authorized redirect URI.
   - `MONGODB_URI`, `MONGODB_DB_NAME`: the same MongoDB as the iOS app.
   - `NEXTAUTH_URL`, `NEXTAUTH_SECRET` (`openssl rand -base64 32`).
3. `npm run dev`, then open http://localhost:3000 (use your browser's mobile view).

## API

All routes need a signed-in session (NextAuth cookie) and use the Google `sub`
as `userId`, exactly like the iOS app's backend.

| Route | Methods |
| --- | --- |
| `/api/database/user` | GET |
| `/api/database/routine` | POST `{ routine }` |
| `/api/database/workout-sessions` | GET, POST, DELETE `{ _id }` |
| `/api/database/workout-session` | GET `?id=`, POST `{ updatedWorkoutSession }` |
| `/api/database/workout-session-exercise` | POST `{ _id, exercises }`, DELETE `{ _id, exerciseIndex }` |
| `/api/database/workout-session-status` | POST `{ _id, status }` |
| `/api/statistics/volume`, `/duration` | GET `?name=` |
| `/api/statistics/reps`, `/reps-weight` | GET `?exerciseId=` |

## Exercise data

`src/data/exercises-*.json` is generated from the iOS app's
`../peak/src/constants/exercises.ts`. Regenerate with `npm run exercises`.

Icons: Apple's SF Symbols may only be used in apps for Apple platforms, so the
web uses SF Symbols look-alikes from Framework7 Icons (MIT), generated into
`src/components/symbols.generated.ts` by `npm run symbols`. Symbols missing
from that set are drawn in `src/components/SymbolView.tsx`.
