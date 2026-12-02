# Event Task Manager

A web application for managing **the work behind an event**: planning, assigning tasks to team members, tracking progress on a Kanban board, and role-based permissions.

- **Bilingual UI (Vietnamese / English)**, switchable with the VI/EN toggle in the sidebar and on the login page.
- **Orange and white** colour scheme.
- A single repository containing the frontend, backend and database (SQLite by default).

> Bản tiếng Việt: [README.md](./README.md)

## Features

- **Events**: create, edit, delete; status (planning, in progress, completed, cancelled); start/end dates, location, budget and accent colour.
- **Tasks**: 4-column Kanban board (To do, In progress, In review, Done) with drag and drop; list view; filters by status, priority, assignee and keyword.
- **Assignments & deadlines**: every task has an assignee, a due date and a priority; overdue tasks are highlighted automatically.
- **Three permission levels**: system administrator, event manager, event member.
- **Members**: add users to an event, change roles, remove members (their tasks are unassigned automatically).
- **Discussion**: comments on each task.
- **Activity log**: records important changes in an event; entries are translated into the selected language.
- **User management** (administrators only): create accounts, change roles, delete accounts.
- **Authentication**: sign up and sign in with email/password; sessions are stored in an `httpOnly` JWT-signed cookie.

## Bilingual design

- All UI text, error messages and activity log entries are available in Vietnamese (default) and English.
- The language is stored in the `etm_lang` cookie (`vi` or `en`), so the server renders the correct language from the first byte and there is no flash of the wrong language.
- Dictionaries live in [`src/lib/i18n.ts`](./src/lib/i18n.ts). To add a language, add a translation with the same set of keys and add its code to `LOCALES`.
- User-generated content (event names, task titles, comments) is not translated.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19 |
| Language | TypeScript |
| UI | Tailwind CSS 3, lucide-react |
| Database | SQLite through Prisma ORM 6 |
| Auth | jose (JWT), bcryptjs |
| Validation | Zod |
| i18n | Hand-written dictionaries + React Context (no external library) |

## Requirements

- Node.js **>= 20**
- npm

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Create the environment file
cp .env.example .env
# Open .env and replace AUTH_SECRET with a random string:
#   openssl rand -hex 32

# 3. Create the database tables
npx prisma migrate deploy

# 4. (Optional) Seed demo data
npm run db:seed

# 5. Start the development server
npm run dev
```

Open <http://localhost:3000> in your browser.

> Steps 1, 3 and 4 can be combined with `npm run setup` (the `.env` file must exist).

### Demo accounts

After running `npm run db:seed`:

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@eventtask.vn` | `123456` |
| Event manager | `manager@eventtask.vn` | `123456` |
| Member | `member@eventtask.vn` | `123456` |
| Member | `logistics@eventtask.vn` | `123456` |

Without seeding, the **first user to register** becomes an administrator.

## Permissions

| Action | Administrator (ADMIN) | Event manager (MANAGER) | Member (MEMBER) | Non-member |
| --- | :---: | :---: | :---: | :---: |
| View events | All | Events they belong to | Events they belong to | No |
| Create events | Yes | Yes | Yes | — |
| Edit, delete events | Yes | Yes | No | No |
| Add, remove members, change roles | Yes | Yes | No | No |
| Create, edit, delete tasks | Yes | Yes | No | No |
| Change task status | Any task | Any task | Only tasks assigned to them | No |
| Comment | Yes | Yes | Yes | No |
| Delete comments | Any comment | Any comment | Only their own | No |
| Manage users | Yes | No | No | No |

Safety rules: every event keeps at least one manager; the system keeps at least one administrator.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Run the production build |
| `npm run db:migrate` | Create a new migration after editing `schema.prisma` |
| `npm run db:deploy` | Apply migrations (used when deploying) |
| `npm run db:seed` | Seed demo data |
| `npm run db:reset` | Wipe the database, re-apply migrations and seed |
| `npm run setup` | Install dependencies, create tables and seed |

## API overview

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Authentication |
| GET | `/api/auth/me` | Current user |
| GET, POST | `/api/events` | List, create events |
| GET, PATCH, DELETE | `/api/events/:id` | Event details, update, delete |
| GET, POST | `/api/events/:id/tasks` | List, create tasks |
| GET, POST | `/api/events/:id/members` | List, add members |
| PATCH, DELETE | `/api/events/:id/members/:userId` | Change role, remove member |
| GET | `/api/events/:id/activities` | Activity log |
| GET, PATCH, DELETE | `/api/tasks/:id` | Task details, update, delete |
| POST | `/api/tasks/:id/comments` | Add a comment |
| DELETE | `/api/tasks/:id/comments/:commentId` | Delete a comment |
| GET, POST | `/api/users` | List, create users (ADMIN) |
| PATCH, DELETE | `/api/users/:id` | Update, delete users (ADMIN) |

Every error response has the shape `{ "error": "message in the selected language", "code": "error code" }`.

## Deployment

1. Set environment variables:
   - `DATABASE_URL`: defaults to `file:./dev.db`. For production, switch to PostgreSQL: change `provider` in `prisma/schema.prisma` to `postgresql`, point `DATABASE_URL` at your database, then run `npx prisma migrate dev` to create a new migration.
   - `AUTH_SECRET`: a random string of at least 32 characters.
   - `COOKIE_SECURE=true` when serving over HTTPS.
2. Run `npm ci && npx prisma migrate deploy && npm run build`, then `npm run start`.

## License

[MIT](./LICENSE)
