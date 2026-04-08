# Mini Trello

Mini Trello is a learning-focused full-stack app built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, and MongoDB.

## Current foundation

- Next.js 16 with App Router and TypeScript
- Tailwind CSS v4 configured through the app globals
- Prisma configured for MongoDB
- Initial domain schema for projects, columns, and tasks
- Prisma client singleton ready for server-side usage

## Project goal

This project exists to practice Next.js and TypeScript while learning how to model data well in MongoDB.

## Current files to know first

- `src/app/page.tsx` for the initial app shell
- `prisma/schema.prisma` for the first MongoDB-oriented data model
- `src/lib/db.ts` for Prisma client reuse
- `.env.example` for the MongoDB connection string shape

## Next implementation steps

1. Decide how a user owns projects in the schema.
2. Add NextAuth with Google login.
3. Choose whether task ordering should be integer-based or gap-based.
4. Build the first board page and wire it to Prisma reads.

## Run locally

```bash
npm install
npm run dev
```

## Notes

- `DATABASE_URL` is required before running Prisma against a real MongoDB instance.
- `prisma db push` has not been executed yet because no real database connection was configured.
