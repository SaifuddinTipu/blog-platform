# Blog Platform

A full-stack blog platform with Next.js 15 App Router (ISR), NestJS API, TipTap rich-text editor, and Algolia search.

## Features

- Next.js 15 App Router with Incremental Static Regeneration (ISR)
- TipTap rich-text editor with auto-save (30s debounce)
- Algolia full-text search sync on publish
- ISR revalidation webhook: backend calls Next.js `/api/revalidate` on post update
- JWT auth with refresh tokens; role-based access (author/admin)
- PostgreSQL + TypeORM: Users, Categories, Tags (many-to-many), Posts, Comments
- Soft-delete comments with admin override
- Server-side metadata (`generateMetadata`) for SEO + OpenGraph
- Automatic slug generation with nanoid suffix for uniqueness

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, TypeScript, Tailwind CSS |
| Rich Text | TipTap (Bold, Italic, Headings, Lists, Blockquote, Code, Link, Image) |
| Backend | NestJS 11, TypeORM, PostgreSQL 15 |
| Auth | JWT (access + refresh tokens) |
| Search | Algolia |
| ISR | Next.js revalidatePath + webhook |

## Architecture

```
Browser → Next.js (ISR) → NestJS API → PostgreSQL
                       ↕ on publish
                   Algolia Index
                       ↕ on update
               /api/revalidate (webhook)
```

## Quick Start

```bash
# 1. Start PostgreSQL
cd backend && docker compose up -d

# 2. Configure and start backend
cd backend && cp .env.example .env
# Edit .env with Algolia credentials (optional — Algolia errors are caught)
npm install && npm run start:dev

# 3. Start frontend
cd frontend
echo "NEXT_PUBLIC_API_URL=http://localhost:3002" > .env.local
echo "REVALIDATION_SECRET=dev-secret" >> .env.local
npm install && npm run dev
```

- API: http://localhost:3002/api
- Frontend: http://localhost:3000

## API Endpoints

### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /auth/register | — | Register (first user = admin) |
| POST | /auth/login | — | Login |
| POST | /auth/refresh | — | Refresh token |

### Posts
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /posts | — | List published posts (filter: category, tag, search) |
| GET | /posts/:slug | — | Get post + increment views |
| POST | /posts | JWT | Create draft |
| PATCH | /posts/:id | JWT | Update post |
| POST | /posts/:id/publish | JWT | Publish + sync Algolia + ISR |
| DELETE | /posts/:id | JWT | Archive post |

### Comments
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /posts/:slug/comments | — | List comments |
| POST | /posts/:slug/comments | JWT | Add comment |
| DELETE | /comments/:id | JWT | Soft-delete (admin or owner) |

## Environment Variables

### Backend
```
PORT=3002
DB_HOST=localhost
DB_PORT=5434
DB_USER=postgres
DB_PASS=postgres
DB_NAME=blog_platform
JWT_SECRET=...
JWT_REFRESH_SECRET=...
ALGOLIA_APP_ID=...
ALGOLIA_API_KEY=...  (Admin key, server-side only)
ALGOLIA_INDEX=posts
NEXTJS_URL=http://localhost:3000
REVALIDATION_SECRET=...
```

### Frontend
```
NEXT_PUBLIC_API_URL=http://localhost:3002
REVALIDATION_SECRET=...
```

## Testing

```bash
cd backend && npm test
# 8 tests: PostsService (findAll filter, ForbiddenException, soft-delete, 404)
#          CommentsService (ForbiddenException, admin override, 404)
```
