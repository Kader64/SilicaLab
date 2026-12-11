# SilicaLab: Requirements

Status: Approved

## 1. Overview
SilicaLab is a platform where teachers publish courses, students learn from them,
pass an exam, and receive a certificate.

## 2. Roles

| Role    | Can do |
|---------|--------|
| Student | Browse courses, enroll, complete lessons, take the exam, download certificate |
| Teacher | Everything a student can, plus create and manage their own courses, lessons and exams |
| Admin   | Manage users and roles, moderate or unpublish courses |

Rules:
- One account has one role, chosen at registration (Student or Teacher).
- Admin is seeded in development from `FullDbSeeder` (hardcoded credentials). In production, the initial admin is created from environment variables during deployment. There is never a public sign-up option for Admin.
- Teacher inheriting student abilities is handled with authorization policies
  (e.g. `CanLearn` policy allows Student and Teacher), not with multiple roles.

## 3. Authentication
- ASP.NET Core + JWT (see ADR-001)
- Short-lived access token (15 min) + rotating refresh token (7 days, stored as SHA-256 hash) (see ADR-002, ADR-005).
- Refresh token stored in an httpOnly cookie (`Secure; SameSite=Strict` in production, `Lax` in development).
- Account lockout: 5 failed attempts → 5-minute lockout.
- Disabling a user revokes all their refresh tokens.

## 4. Main user flow
1. A teacher creates a course (title, description, lessons, exam) and publishes it.
2. A student enrolls in the course.
3. The student goes through the lessons and progress is tracked.
4. When all lessons are completed, the exam unlocks.
5. If the student reaches the pass mark, a certificate is generated
   (PDF with a unique verification code).

## 5. Course structure

```
Course
 ├── title, description, cover (gradient or image), category, level
 ├── status: Draft → Published → Unpublished / Suspended (by teacher or admin)
 ├── teacher (owner)
 └── Lessons (ordered)
      ├── title
      ├── order
      ├── content (Markdown)
      └── optional video URL (YouTube / Vimeo)
Exam (one per course)
 └── Questions → Answers
```

Rules:
- A course is visible to students only when Published.
- A course needs at least one lesson and a valid exam before it can be published.
- Only the owning teacher can edit a course. Admin can suspend any course.
- Lessons are a flat ordered list in the MVP (sections/modules can come later).
- A course has a cover: either a gradient (from fixed palette + icon) or an external image URL.

## 6. Lesson content (MVP)
- A lesson has a title, an order, and a Markdown body.
- A lesson may have one optional video URL (YouTube or Vimeo).
- No file uploads in the MVP.

Implementation notes:
- Store only the URL in the database, never video files.
- Validate that the URL's host is on an allowlist (youtube.com, youtu.be, vimeo.com, player.vimeo.com).
- Frontend renders Markdown with a sanitizing renderer, and embeds video via an
  iframe built from the parsed video ID, never from the raw URL.

## 7. Exam rules (MVP)

### Structure
```
Exam
 ├── passMarkPercent
 ├── maxAttempts          (optional, null = unlimited)
 ├── timeLimitMinutes     (optional)
 ├── maxFocusLosses       (default 3, range 0-20)
 └── Questions (ordered)
      ├── text
      ├── order
      ├── isArchived
      └── Answers (text, isCorrect, order, isArchived)
```

### Question type
- Single choice only: each question has 2-6 answers, exactly one is correct.

### Grading
- Graded on the server.
- Correct answers are never sent to the client before the attempt is submitted.
  Student-facing question DTOs have no `isCorrect` field.
- Score = correct answers / total questions, as a percentage.
- All questions have equal weight.

### Publish validation
- The exam has at least 1 active (non-archived) question.
- Every active question has 2-6 active answers and exactly one active correct answer.

### Exam settings 

| Setting | Value |
|---------|-------|
| Pass mark | 70% by default, set per exam by the teacher (range 0-100%) |
| Max attempts | Set per exam by the teacher. Default: **unlimited** |
| Time limit | Optional, per exam, enforced on the server |
| Max focus losses | 3 by default, set per exam by the teacher (range 0-20). After this many tab/window switches, the attempt is cancelled. |
| Question order | Shuffled per attempt (answers shuffled too), deterministic via seed |
| Unlock rule | All lessons completed |

### Result visibility
- After an attempt, the student sees **only**: score (%), pass/fail, and the pass mark.
- No per-question feedback and no correct answers, on pass or fail.
- Rationale: protects exam integrity, so answers can't be pieced together
  across attempts or shared between students.
- The API response for a submitted attempt has no question-level data.

### Attempt limit rules
- Limit is per student per exam, counted over that student's attempts.
- Every started attempt counts (Submitted, Expired, and Cancelled too), so abandoning an
  attempt does not give a free retry.
- When the limit is reached, the student cannot start a new attempt and sees
  "No attempts left".
- Changing the limit applies to everyone from then on. Lowering it never
  deletes existing attempts.

### Focus loss & expiry handling
- Focus losses are tracked per attempt. Exceeding `maxFocusLosses` cancels the attempt (score 0, status Cancelled).
- Time limit is enforced server-side. Expired attempts are auto-submitted (status Expired).
- Both expired and cancelled attempts count toward the attempt limit.

## 8. Certificate

### Issuing
- Issued automatically on the first passing attempt for a course.
- One certificate per student per course. Later attempts don't create new ones.

### Contents
- Student full name
- Course title
- Teacher name
- Score (%) and completion date
- Unique verification code (e.g. `LH-7K2M-9QXD`, random, not guessable)

### PDF generation (confirmed)
- PDF is generated **on demand** with QuestPDF when the student downloads it.
- The database stores only the certificate record, which is the single source of truth.
- No file storage is needed.

### Snapshot rule
- The certificate record stores the student name, course title and teacher name
  as they were at issue time.
- Renaming a course or changing a profile later does not alter issued certificates.

### Verification
- Public endpoint `GET /api/certificates/verify/{code}` (no login) showing: valid/invalid/revoked,
  student name, course title, teacher name, score, date.
- Returns the same response for unknown codes (no code enumeration).
- Rate-limited by the global API rate limiter.

### Revocation
- Admin can revoke a certificate (e.g. cheating). A revoked code shows as "revoked".
- Revocation requires a reason.

## 9. Admin

### Users
- List, search, and filter by role and status. View a user's counts
  (courses, enrollments, certificates).
- Disable or enable an account. Disabling revokes all of the user's refresh tokens.
- Change a role between Student and Teacher. Changing a role also revokes
  refresh tokens, so the new role applies at the next login (the old access token
  lives at most 15 minutes).
- Teacher → Student is blocked while the user owns any course.
- Safeguards: an admin cannot disable or demote themselves, and admin accounts
  cannot be disabled or modified through the UI at all.

### Courses
- List all courses in any status, with filters. Read-only view of the content.
- Suspend a course with a required reason (shown to the teacher).
- Restore a suspended course (it becomes Unpublished).

### Certificates
- Search by code or student name. Revoke with a required reason, or restore.

### Categories
- Create, rename and delete. Deletion is blocked while courses use the category.

### Dashboard
- Counts only: users by role, courses by status, enrollments, certificates issued.
- Recent activity feed (last 5 audit log entries).

### Audit log
- Every admin action (user disabled/enabled, role changed, course suspended/restored,
  certificate revoked/restored, category created/renamed/deleted) writes an audit
  record in the same transaction as the change.
- The log is append-only. An admin viewer endpoint (`GET /api/admin/audit`) is implemented with filtering by action, time range, and search.

### Out of scope for the MVP
- Creating more admins, editing course content as admin, deleting users,
  messaging teachers.