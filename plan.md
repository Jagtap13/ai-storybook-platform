# Plan: Parent/Teacher Supervision

## Goal
Add parent/teacher supervision to the storybook app (Django/DRF + JWT, React/Vite) while
keeping the existing UI. A student invites an adult via a one-time 24-hour code; adults
get read-only access to their linked students' stories (with images) and quiz scores
(date + time taken). All access is enforced server-side.

## What exists (verified)
- `users.models.StudentProfile` already has role choices `student` / `parent` (`users/models.py`).
- `users.permissions.IsStudent` is the only custom permission (`users/permissions.py`).
- Story endpoints (`stories/views.py`, `stories/urls.py`) are all student-scoped via `IsStudent` + `student=self.request.user.studentprofile`. Story list/detail, page image generation.
- Quiz endpoints (`quizzes/views.py`, `quizzes/urls.py`) are all student-scoped via `IsStudent`. Quiz generate, detail, submit, attempts.
- `storybook-frontend/src/pages/ParentHome.jsx` is a placeholder; `ProtectedRoute` already gates `/parent` to `parent` role; `App.jsx` routes `/parent` to `ParentHome`.
- `config/urls.py` includes `api/auth/`, `api/stories/`, `api/quizzes/`.
- `stories/throttles.py` provides the throttle pattern (ScopedRateThrottle, SimpleRateThrottle).
- `quizzes/serializers.QuizAttemptSerializer` exposes score, time_taken_sec, submitted_at.

## Approach (branch: feature/supervision from latest master)

### 1. New Django app `supervision`
Add `supervision` app with models, views, serializers, urls, tests.
Register in `INSTALLED_APPS` and include `supervision/urls.py` at `api/supervision/`.

### 2. Models (`supervision/models.py`)
- `InviteCode`: `code` (random 8-char, unique), `student` FK StudentProfile, `created_at`, `expires_at` (created + 24h), `used_at` (nullable), `used_by` FK StudentProfile (parent), nullable. `is_valid` property: not used, not expired.
- `AdultStudentLink`: `adult` FK StudentProfile (role parent), `student` FK StudentProfile (role student), `created_at`. `unique_together (adult, student)`.

### 3. Permissions (`users/permissions.py`)
- Add `IsParent` mirroring `IsStudent` with role="parent".

### 4. Rate limit code entry
- Add `INVITE_CODE_ENTRY_RATE` setting (e.g. `10/hour`).
- Add `InviteCodeEntryThrottle(ScopedRateThrottle)` in `supervision/throttles.py` with scope `invite_code_entry`, reading from settings.

### 5. Endpoints (URLs under `api/supervision/`)

Student side (IsStudent):
- `POST /invite-codes/` — generate a random code expiring in 24h (rate-limited per student; e.g. 5/day). Returns `{ code, expires_at }`.
- `GET /linked-adults/` — list linked adults (username, role) for this student.
- `DELETE /linked-adults/<adult_profile_id>/` — unlink an adult (student side). 404 if not linked.

Adult side (IsParent):
- `POST /link/` — body `{ code }`. Validates code (not expired/used/wrong → same 400 "Invalid or expired invite code."). Creates AdultStudentLink. Rate-limited. Returns `{ student: { id, username } }`.
- `GET /students/` — list linked students (id, username).
- `GET /students/<student_id>/stories/` — list that student's stories (reuse StorySerializer, read-only). 404 if not linked.
- `GET /students/<student_id>/stories/<story_id>/` — retrieve a single story with pages/images (reuse StorySerializer). 404 if not linked. Read-only (no generate/delete).
- `GET /students/<student_id>/quiz-attempts/` — list attempts for that student (QuizAttemptSerializer with quiz/story info, date+time). 404 if not linked.
- `DELETE /students/<student_id>/` (or `/unlink/<student_id>/`) — unlink a student (adult side).

All adult-side queries filter by `AdultStudentLink.objects.filter(adult=..., student=...)` existence; 404 otherwise. No Gemini/Cloudflare calls anywhere in these views.

### 6. Serializers (`supervision/serializers.py`)
- `InviteCodeSerializer` (code, expires_at)
- `LinkedAdultSerializer` (profile id, username)
- `LinkedStudentSerializer` (profile id, username)
- `LinkByCodeSerializer` (code)
- Reuse `StorySerializer` and `QuizAttemptSerializer` from stories/quizzes.

### 7. Frontend (minimal, keep existing UI)
- `ParentHome.jsx`: fetch `/supervision/students/`, list students; clicking a student shows stories + quiz attempts. Use existing styling. Read-only (no generate/delete buttons).
- Student side: add a small "Invite a parent/teacher" section (could be on Dashboard or a modal) — generate code, display code + expiry, list linked adults with unlink buttons. Keep changes minimal; reuse existing components.

### 8. Tests (`supervision/tests.py` + updates)
Cover (per requirements):
- expired code → 400 same message
- reused code → 400 same message
- wrong code → 400 same message
- unlinked adult → 404
- student calling adult endpoints → 403
- adult calling student endpoints → 403
- access after unlinking → 404
- one adult many students, student several adults
- code works once
- adult views never call Gemini/Cloudflare (mock generate_image/generate_json and assert not called)
- run all backend tests + frontend build

### 9. Migrations
- `python manage.py makemigrations supervision` then migrate (test DB handles migration).

### 10. Settings
- Add `INVITE_CODE_ENTRY_RATE` and `INVITE_CODE_GENERATE_RATE` to settings with decouple defaults.

## Viva notes (decision explanations)
- Invite code is random, short-lived, single-use: limits brute force + sharing window; same error avoids leaking validity state.
- Rate limit on code entry: prevents brute-force guessing of 8-char codes.
- Link stored as separate M2M-ish table (AdultStudentLink) so unlink is instant and queries are simple `exists()` checks.
- 404 (not 403) for unlinked students: doesn't leak existence of a student account to unlinked adults.
- Read-only adult views reuse existing serializers but expose only GET; no write paths, no AI calls.
- Roles enforced via IsStudent/IsParent + per-query link checks: defense in depth.

## Out of scope
- Email/SMS invites, admin UI, audit logs, push notifications.
- No changes to existing story/quiz generation logic.
- No new dependencies.

## Verification
- `python manage.py test` (all apps) passes.
- `cd storybook-frontend && npm run build` succeeds.
- Manual smoke: student generates code → adult links → views stories/attempts → unlink → 404.
