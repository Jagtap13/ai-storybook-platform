## Current task
Parent/teacher supervision. Read docs/supervision.md before starting.

Add parent/teacher supervision to my storybook app (Django/DRF + JWT,
React/Vite). Keep my existing UI.

BEFORE CODING
Read the user roles, models, permissions, story and quiz views, and the
ParentHome page. Tell me what exists, propose a short plan and wait for
my approval. Work on a new branch, feature/supervision, from the latest
master.

LINKING
- A student generates a random invite code that expires in 24 hours and
  works once.
- A parent or teacher enters it to link. One adult can have many students,
  and a student can have several adults.
- Students can see who is linked and remove them. Adults can unlink too.
- Rate limit code entry, and give the same error for wrong, used and
  expired codes.

VIEWING (read-only)
- The adult sees a list of linked students, then each one's stories with
  images, and quiz scores with date and time taken.
- They can't edit, delete, generate or take quizzes.
- Viewing must never trigger Gemini or Cloudflare calls.

SECURITY
- Enforce roles and the link on the server in every query.
- Return 404 for students who aren't linked.
- Removing a link removes access immediately.

TESTS
Cover expired and reused codes, unlinked adults, students calling adult
endpoints, adults calling student endpoints, and access after unlinking.
Run all backend tests and the frontend build.

Explain each decision briefly for my viva. Don't commit secrets or push
without asking.