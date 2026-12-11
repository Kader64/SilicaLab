# SilicaLab

A learning platform where **teachers** publish courses, **students** learn from them, pass an exam, and receive a **verifiable certificate**.


## Features

### Authentication & Authorization
- **Roles:** Student, Teacher, Admin (with role-based authorization policies)
- **JWT Authentication:** Short-lived access tokens (15 min) + rotating refresh tokens (7 days, stored as SHA-256 hash)
- **Security:** Refresh tokens in httpOnly cookies, account lockout after 5 failed attempts, token reuse detection
- **Policies:** `CanLearn` (Student + Teacher), `CanTeach` (Teacher), `AdminOnly` (Admin)

### Course Management (Teacher)
- Create, edit, reorder lessons with Markdown content and optional YouTube/Vimeo video links
- Course cover: gradient (from fixed palette + icon) or external image URL
- Course lifecycle: Draft → Published → Unpublished / Suspended (by teacher or admin)
- Publish validation: requires at least one lesson and a valid exam

### Learning (Student)
- Browse and filter published courses by category, level, search
- Enroll in courses, track lesson completion progress
- Lessons unlock sequentially; exam unlocks after all lessons completed

### Exams
- Single-choice questions (2–6 answers, exactly one correct)
- Server-side grading; correct answers never exposed to client
- Configurable: pass mark (default 70%), max attempts (default unlimited), time limit, max focus losses (default 3)
- Question & answer order shuffled per attempt (deterministic via seed)
- Focus loss tracking (tab/window switches); exceeding limit cancels attempt
- Time limit enforced server-side; expired attempts auto-submitted
- Results show only: score (%), pass/fail, pass mark — no per-question feedback

### Certificates
- Issued automatically on first passing attempt (one per student per course)
- PDF generated on-demand with QuestPDF (no file storage)
- Unique verification code (e.g., `LH-7K2M-9QXD`, cryptographically random)
- Snapshot rule: student name, course title, teacher name frozen at issue time
- Public verification endpoint: `GET /api/certificates/verify/{code}` (no login, rate-limited)
- Admin can revoke/restore certificates with required reason

### Admin Panel
- **Users:** List, search, filter by role/status; enable/disable accounts; change roles (with safeguards: cannot demote teacher with courses, cannot self-disable)
- **Courses:** View all courses in any status; suspend/restore with reason
- **Certificates:** Search by code or student name; revoke/restore
- **Categories:** CRUD with deletion blocked if courses use the category
- **Dashboard:** Counts (users by role, courses by status, enrollments, certificates) + recent activity feed
- **Audit Log:** Append-only log of all admin actions with filtering (action, time range, search)

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, Axios, TanStack Query |
| Backend | ASP.NET Core Web API (controllers + services), EF Core |
| Database | PostgreSQL (UUIDv7 primary keys, code-first migrations) |
| PDF Generation | QuestPDF |
| Infrastructure | Docker, Docker Compose, GitHub Actions |

## Project Structure

```
SilicaLab/
├── docs/                    # Requirements, architecture, database design, ADRs
│   ├── 01-requirements.md   # Detailed functional requirements
│   ├── 02-architecture.md   # Architecture decisions, backend structure, auth flow
│   ├── 03-database.md       # Database schema, relationships, conventions
│   └── adr/                 # Architecture Decision Records (ADR-001 to ADR-006)
├── src/
│   ├── SilicaLab.Api/       # ASP.NET Core API project
│   │   ├── Controllers/     # HTTP endpoints
│   │   ├── Services/        # Business logic (Teacher, Student, Admin)
│   │   ├── Data/            # EF Core entities, configurations, migrations, seeders
│   │   ├── Dtos/            # Data transfer objects
│   │   └── Common/          # Shared utilities
│   └── SilicaLab.Web/       # React + TypeScript frontend
├── docker/                  # Dockerfiles for API and Web
├── docker-compose.yml       # Development: PostgreSQL only
└── docker-compose.prod.yml  # Production: db + api + web (nginx)
```

### Prerequisites

- [Docker](https://www.docker.com/) (for containerized development & production)
- [.NET 10 SDK](https://dotnet.microsoft.com/download) (for local API development)
- [Node.js 18+](https://nodejs.org/) (for local frontend development)

## Documentation

| Document | Description |
|---|---|
| [Requirements](./docs/01-requirements.md) | Complete functional specification |
| [Architecture](./docs/02-architecture.md) | Architecture decisions, backend layers, auth flow |
| [Database Design](./docs/03-database.md) | Entity relationships, tables, indexes, conventions |
| [ADRs](./docs/adr/) | Architecture Decision Records (001–006) |

## License

MIT
