# FinanceOS Mobile

Expo SDK 56 client for the FinanceOS API.

## Local setup

1. Copy `.env.example` to `.env`.
2. Set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` and `EXPO_PUBLIC_API_URL`.
3. Enable **Native API** in Clerk's Native applications settings.
4. Run `npm install` and `npm start` from this directory.

EAS profiles map explicitly to the `development`, `preview`, and `production` EAS environments. Cloud builds validate `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` before installation; production requires HTTPS.

For a physical phone, `EXPO_PUBLIC_API_URL` must use the computer's LAN address rather than `localhost` (for example, `http://192.168.1.20:3000`). The Next.js server must use Clerk auth mode for production mobile sessions.

## Validation

```bash
npm run typecheck
npm run export:web
```
