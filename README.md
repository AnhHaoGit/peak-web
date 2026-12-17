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
   - Notifications (optional, see below): `NEXT_PUBLIC_VAPID_PUBLIC_KEY`,
     `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`.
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
| `/api/database/profile` | PATCH `{ name?, birthday?, customPicture?, timezone?, notificationSettings? }` |
| `/api/database/user` | DELETE (deletes the account and all its data) |
| `/api/database/achievements` | GET, POST, DELETE `{ _id }` |
| `/api/database/measurements` | GET, POST `{ date, entries: [{ type, value }] }`, DELETE `{ _id }` |
| `/api/database/weekly-plan` | GET, PUT `{ weeklyPlan }` |
| `/api/push/subscribe` | POST `{ subscription }`, DELETE `{ endpoint }` |
| `/api/push/test` | POST |
| `/api/cron/notifications` | GET, `Authorization: Bearer $CRON_SECRET` |

`GET /api/database/workout-sessions?tz=<IANA zone>` first creates today's
sessions from the weekly plan (once per plan item per day, marked with
`planItemId` + `planDate`), so they also show up in the iOS app.

New data lives next to the iOS app's: collections `achievements`,
`measurements`, `pushSubscriptions`, and fields on `users` (`weeklyPlan`,
`birthday`, `customPicture`, `timezone`, `notificationSettings`).

## Notifications (Web Push)

- **iPhone/iPad**: iOS 16.4+, and only after the user adds Peak to the Home
  Screen (Safari → Share → Add to Home Screen) and opens it from there.
- **Android**: Chrome, Edge, Firefox, Samsung Internet — works in the browser.

Setup:

1. `npx web-push generate-vapid-keys` → put the keys in
   `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`; set
   `VAPID_SUBJECT=mailto:you@example.com`.
2. Set `CRON_SECRET` to a long random string.
3. Call `GET /api/cron/notifications` every 5–15 minutes with the header
   `Authorization: Bearer <CRON_SECRET>`. It creates today's planned
   sessions, sends the morning summary at each user's time and reminds before
   each workout. Options:
   - Vercel Pro: add a cron in `vercel.json`
     (`{ "crons": [{ "path": "/api/cron/notifications", "schedule": "*/10 * * * *" }] }`);
     Vercel sends `CRON_SECRET` automatically.
   - Vercel Hobby only allows daily crons, so use a free external scheduler
     (e.g. cron-job.org) with the header above.

## Exercise data

`src/data/exercises-*.json` is generated from the iOS app's
`../peak/src/constants/exercises.ts`. Regenerate with `npm run exercises`.

Icons: Apple's SF Symbols may only be used in apps for Apple platforms, so the
web uses SF Symbols look-alikes from Framework7 Icons (MIT), generated into
`src/components/symbols.generated.ts` by `npm run symbols`. Symbols missing
from that set are drawn in `src/components/SymbolView.tsx`.
