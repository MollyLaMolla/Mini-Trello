# Mini Trello

Mini Trello is a learning-focused full-stack app built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, and MongoDB.

## Current foundation

- Next.js 16 with App Router and TypeScript
- Tailwind CSS v4 configured through the app globals
- Prisma configured for MongoDB
- Auth.js with Prisma Adapter wired for Google login
- Domain schema for users, auth records, projects, columns, and tasks
- Prisma client singleton ready for server-side usage
- Lightweight Socket.IO event channel for board live updates

## Project goal

This project exists to practice Next.js and TypeScript while learning how to model data well in MongoDB.

## Current files to know first

- `src/app/page.tsx` for the initial app shell
- `src/auth.ts` for Auth.js configuration
- `prisma/schema.prisma` for the first MongoDB-oriented data model
- `src/lib/db.ts` for Prisma client reuse
- `.env.example` for the MongoDB connection string shape

## Next implementation steps

1. Configure Google OAuth credentials and a real MongoDB connection.
2. Complete the first login and inspect the users, accounts, and sessions collections.
3. Choose whether task ordering should be integer-based or gap-based.
4. Build the first board page and wire it to Prisma reads.

## Run locally

```bash
npm install
npm run dev
```

`npm run dev` now starts both Next.js and the lightweight realtime event server.

## Notes

- `DATABASE_URL` is required before running Prisma against a real MongoDB instance.
- `AUTH_SECRET`, `AUTH_GOOGLE_ID`, and `AUTH_GOOGLE_SECRET` are required before Google login will work.
- `REALTIME_INTERNAL_SECRET` and `NEXT_PUBLIC_REALTIME_URL` control the local Socket.IO sync channel.
- `prisma db push` has not been executed yet because no real database connection was configured.
- With the current setup, a successful Google login should create or reuse a document in `users`, link it in `accounts`, and persist an active record in `sessions`.
