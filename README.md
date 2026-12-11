# SilicaLab

A learning platform where **teachers** publish courses, **students** learn from them, pass an exam, and receive a **verifiable certificate**.


## Features

- **Auth & Security:** Role-based access (`Student`, `Teacher`, `Admin`), short-lived JWTs + rotating refresh tokens in `httpOnly` cookies (SHA-256 hashed), token reuse detection, and brute-force account lockout.

- **Course Authoring (Teacher):** Markdown lessons with optional YouTube/Vimeo embeds, custom gradient/image covers, and lifecycle management (`Draft` → `Published` → `Unpublished`/`Suspended`) with publish validation.

- **Learning Path (Student):** Course catalog with search/filtering, enrollment tracking, and sequential unlocking (lessons → final exam).

- **Anti-Cheat Exams:** Server-side grading (answers never exposed to client), deterministic question/option shuffling per attempt, enforced time limits with auto-submit, and tab-switch (focus loss) detection.

- **Verifiable Certificates:** Auto-issued on exam pass with immutable data snapshots, on-demand PDF generation via **QuestPDF**, unique verification codes (`LH-7K2M-9QXD`), and a rate-limited public verification endpoint.

- **Admin Panel & Audit:** User/role management with safety guards, course moderation, certificate revocation, category CRUD, system metrics dashboard, and an append-only admin audit log.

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
