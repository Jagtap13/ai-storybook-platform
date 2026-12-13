================================================================================
  STORYBOOK PLATFORM — PROJECT REFERENCE
  Last updated: 2026-07-25
================================================================================

This file contains a full description of the project. Update it by telling Kiro
"update the readme" and describing what changed.

--------------------------------------------------------------------------------
1. WHAT IS THIS PROJECT?
--------------------------------------------------------------------------------

StoryBook is a full-stack educational web application for children. Students
log in, set up a profile (age, reading level, favourite topics), and then
generate and read AI-powered stories. At the end of each story they take a quiz
to test their comprehension and vocabulary. Parents and teachers can also
register to supervise learners.

The AI story and quiz generation is currently implemented with placeholder text.
The plan noted in the code comments is to replace those placeholders with real
calls to Google Gemini.

--------------------------------------------------------------------------------
2. TECH STACK
--------------------------------------------------------------------------------

Backend
  - Python / Django 6.0.7
  - Django REST Framework 3.17.1
  - JWT authentication via djangorestframework_simplejwt 5.5.1
  - MySQL database (mysqlclient 2.2.8 / PyMySQL 1.2.0)
  - CORS handled by django-cors-headers 4.9.0
  - Served via ASGI (asgiref 3.12.1)
  - Environment config via python-decouple (reads .env file)

Frontend
  - React 19 with Vite 8 as the build tool
  - React Router 7 for client-side routing
  - Tailwind CSS 4 for styling
  - Axios 1.18.1 for all API calls
  - Linted with oxlint

--------------------------------------------------------------------------------
3. REPOSITORY STRUCTURE
--------------------------------------------------------------------------------

storybook-platform/
  manage.py                   Django entry point
  requirements.txt            Python dependencies
  .env                        Environment variables (not committed)
  .gitignore
  .github/                    GitHub Actions / workflows

  config/                     Django project config
    settings.py               All Django settings
    urls.py                   Root URL configuration
    asgi.py / wsgi.py

  users/                      Django app — user profiles
  authentication/             Django app — register, login, JWT
  stories/                    Django app — story generation and reading
  quizzes/                    Django app — quiz generation and submission

  storybook-frontend/         React application
    src/
      api/axios.js            Configured Axios instance
      components/
        ProtectedRoute.jsx    Auth guard for private pages
        StarField.jsx         Animated star background (UI decoration)
        ShootingStar.jsx      Animated shooting stars (UI decoration)
        FloatingBooks.jsx     Floating book icons (UI decoration)
      pages/
        Login.jsx
        Register.jsx
        Onboarding.jsx
        Dashboard.jsx
        StoryReader.jsx
        Quiz.jsx
        QuizResults.jsx
    public/
    index.html
    vite.config.js
    package.json

  venv/                       Python virtual environment (not committed)

--------------------------------------------------------------------------------
4. DATABASE
--------------------------------------------------------------------------------

Engine: MySQL
Connection credentials are read from the .env file:
  DB_NAME, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT

The SECRET_KEY and DEBUG flag are also read from .env.

--------------------------------------------------------------------------------
5. DJANGO APPS & DATA MODELS
--------------------------------------------------------------------------------

--- users ---
  StudentProfile
    - user          OneToOne -> Django's built-in User model
    - role          "student" or "parent" (parent also covers teachers)
    - age           PositiveInteger, optional, must be 3–18
    - learning_level  free text ("beginner", "intermediate", "advanced")
    - favourite_topics  JSON array of topic strings

--- authentication ---
  No custom models. Handles:
    - Registration (creates User + StudentProfile together)
    - Login (returns JWT access + refresh tokens)
    - /me endpoint (get or update the current user's profile)

--- stories ---
  Story
    - student       ForeignKey -> StudentProfile
    - title         CharField
    - topic         CharField (e.g. "space", "animals")
    - difficulty    CharField ("easy", "medium", "hard")
    - moral_theme   CharField (optional)
    - created_at    DateField (auto)

  StoryPage
    - story         ForeignKey -> Story
    - page_number   PositiveInteger
    - text          TextField
    - Ordered by page_number

--- quizzes ---
  Quiz
    - story         OneToOne -> Story (one quiz per story)
    - created_at    DateTimeField (auto)

  QuizQuestion
    - quiz          ForeignKey -> Quiz
    - question_type "mcq", "true_false", or "vocabulary"
    - question_text TextField
    - options       JSON array of answer strings
    - correct_answer CharField

  QuizAttempt
    - quiz          ForeignKey -> Quiz
    - student       ForeignKey -> StudentProfile
    - score         PositiveInteger (0–100, percentage)
    - time_taken_sec PositiveInteger (default 0 — not yet wired up in the UI)
    - submitted_at  DateTimeField (auto)

--------------------------------------------------------------------------------
6. API ENDPOINTS
--------------------------------------------------------------------------------

Base URL: http://127.0.0.1:8000/api

Authentication (all public unless noted)
  POST  /api/auth/register/  Register a new user. Body: username, email, password, role.
  POST  /api/auth/login/     Obtain JWT tokens. Body: username, password.
  POST  /api/auth/refresh/   Refresh an access token using a refresh token.
  GET   /api/auth/me/        [Auth required] Get current user's profile.
  PATCH /api/auth/me/        [Auth required] Update age, learning_level, favourite_topics.

Stories (all require auth)
  POST  /stories/generate/     Generate a new story. Body: topic, difficulty.
  GET   /stories/              List all stories for the logged-in student.
  GET   /stories/<id>/         Get a single story with all its pages.

Quizzes (all require auth)
  POST  /quizzes/generate/<story_id>/   Generate (or return existing) quiz for a story.
  GET   /quizzes/<id>/                  Get a quiz with all its questions.
  POST  /quizzes/<quiz_id>/submit/      Submit answers. Body: { answers: { question_id: answer } }.
                                            Returns: score (%), correct_count, total_question, per-question results.

--------------------------------------------------------------------------------
7. JWT CONFIGURATION
--------------------------------------------------------------------------------

Access token lifetime:   60 minutes
Refresh token lifetime:  7 days
Auth header format:      Authorization: Bearer <token>

The frontend stores both tokens in localStorage ("access" and "refresh").
The Axios instance in src/api/axios.js automatically attaches the access token
to every request via a request interceptor.

--------------------------------------------------------------------------------
8. CORS CONFIGURATION
--------------------------------------------------------------------------------

The backend allows requests from:
  http://localhost:5173
  http://127.0.0.1:5173
(The default Vite dev server address.)

--------------------------------------------------------------------------------
9. FRONTEND PAGES & USER FLOW
--------------------------------------------------------------------------------

1. /register
   - User enters username, email, password, and selects role (Student or
     Parent/Teacher).
   - On success, redirected to /login.

2. /login
   - User enters username and password.
   - On success, tokens are saved to localStorage.
   - If the user's age is not set (first login), redirected to /onboarding.
   - Otherwise, redirected to /dashboard.

3. /onboarding  [protected]
   - Three-step form: age → reading level → favourite topics.
   - Topics available: animals, space, friendship, adventure, magic, ocean.
   - On finish, PATCHes /auth/me/ and redirects to /dashboard.

4. /dashboard  [protected]
   - Shows a form to generate a new story (topic + difficulty).
   - Lists all the user's previously generated stories.
   - Each story links to /story/<id>.

5. /story/:id  [protected]
   - Fetches the story and displays it page by page with Previous / Next buttons.
   - On the last page, shows a "Take the Quiz" button linking to /quiz/<story_id>.

6. /quiz/:id  [protected]
   - POSTs to /quizzes/generate/<story_id>/ to get (or create) the quiz.
   - Renders each question with radio-button options.
   - On submit, POSTs answers to /quizzes/<quiz_id>/submit/ and navigates to
     /quiz-results/<quiz_id> with the result data passed via router state.

7. /quiz-results/:id  [protected]
   - Displays overall score (percentage) and correct count.
   - Shows each question with the submitted answer (green if correct, red if not)
     and the correct answer for wrong ones.

--------------------------------------------------------------------------------
10. UI THEME
--------------------------------------------------------------------------------

The Login and Register pages have a fully themed "space / fantasy" look:
  - Dark space background
  - Animated star field, shooting stars, floating book icons
  - Purple accent colour, gold headings
  - Branding: "StoryBook — AI Stories for Young Adventurers"
  - Google sign-in button is present but disabled ("Coming soon!")

The post-login pages (Dashboard, StoryReader, Quiz, QuizResults, Onboarding)
currently use a plain slate-100 background — the decorative theme has not been
applied to them yet.

--------------------------------------------------------------------------------
11. KNOWN PLACEHOLDERS / WORK IN PROGRESS
--------------------------------------------------------------------------------

- Story generation (POST /api/stories/generate/) currently creates a hardcoded
  3-page story instead of calling Gemini. The comment in stories/views.py says
  "Temporary placeholder - will be replaced after gemini real call."

- Quiz generation (POST /api/quizzes/generate/<story_id>/) similarly creates
  three hardcoded questions (one MCQ, one true/false, one vocabulary). The
  comment says "TEMPORARY placeholder — will be replaced with real Gemini call later."

- time_taken_sec on QuizAttempt is always saved as 0. The frontend does not
  measure or submit quiz timing yet.

- Google sign-in shown on Login/Register pages is disabled and not implemented.

- The users app has no URL routes — the /auth/me/ endpoint in the authentication
  app handles all profile reads and updates.

--------------------------------------------------------------------------------
12. HOW TO RUN (DEVELOPMENT)
--------------------------------------------------------------------------------

Backend
  1. Create and activate a Python virtual environment (venv/).
  2. pip install -r requirements.txt
  3. Set up .env with: SECRET_KEY, DEBUG, DB_NAME, DB_USER, DB_PASSWORD,
     DB_HOST, DB_PORT.
  4. python manage.py migrate
  5. python manage.py runserver
     (Runs at http://127.0.0.1:8000)

Frontend
  1. cd storybook-frontend
  2. npm install
  3. npm run dev
     (Runs at http://localhost:5173)

================================================================================
END OF FILE
================================================================================
