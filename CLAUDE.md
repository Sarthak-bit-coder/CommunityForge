# CommunityForge: instructions for Claude

Read this before changing anything. It explains what the app is, how to run and test it, the
rules the code follows, and exactly how to save and push work.

## What this is

One website with two apps behind a shared web UI:

| Part | Folder | Stack | Port |
|---|---|---|---|
| Web app (the only thing people open) | `accessforge/apps/web` | Next.js 16, React 19, Tailwind v4, `motion` | 3000 |
| Community service: incidents, lost and found, updates, alerts, accounts, admin | `community/` | Flask, SQLite | 5000 |
| Routes API: sidewalk barriers, reviews, repair planning | `accessforge/services/api` | FastAPI, PostgreSQL + PostGIS | 8000 |

The web app proxies `/api/community/*` and `/auth/google/*` to Flask, and `/api/*` (reports,
reviewer, admin, planning, routing...) to FastAPI. Routes are in `accessforge/apps/web/next.config.ts`.

**Next.js 16 is newer than your training data.** Before writing Next code, read the guide in
`accessforge/apps/web/node_modules/next/dist/docs/`. `next dev` writes `accessforge/apps/web/AGENTS.md`;
it is git-ignored, don't commit it.

### Site map (`accessforge/apps/web/src/lib/navigation.ts` is the source of truth)
- `/`: home. Introduces both apps, a door into each, then the Routes story.
- Community: `/community`, `/incidents`, `/lost-found`, `/updates`, `/notifications`, `/community/pilot`.
- Routes: `/routes`, `/barriers`, `/report`, `/trips`, `/verify`, `/planner`, `/routes/analysis`, `/pilot`.
- Shared by both: `/account` (plus `/account/forgot`, `/account/reset`, `/account/google`), `/admin`, `/accessibility`.

### Accounts and roles (one account for both apps)
- People sign up and sign in on the Community service: email/password or Google.
- Flask signs a short-lived token (HMAC-SHA256 with `ROUTES_SSO_SECRET`). It stores the token in the
  HttpOnly `cf_routes` cookie on `/api` (see `keep_routes_cookie` in `community/app.py`).
- The Routes API checks that cookie in `accessforge_api/auth.py`. Each role can do the following:
  - `member` can report barriers.
  - `reviewer`, granted by an admin, can verify reports.
  - `admin` can do everything.
- `ROUTES_SSO_SECRET` must be identical in `community/.env` and `accessforge/services/api/.env`.
- Admins sign in at `/admin` with a name plus an authenticator-app code. The names come from
  `ADMIN_TOTP_<name>` lines in `community/.env`. In `community/`, `python authenticator.py <Name>`
  adds one to `.env` and saves a QR code to scan into an authenticator app, in `instance/admin_qr/`
  (git-ignored). Restart the service afterwards.
- Reviewer keys (`REVIEWER_KEYS`) still work for scripts, but the UI never asks for one.

## First-time setup

Never commit `.env` files or put real secrets in code. Copy the examples and fill them in:

```sh
# Community service
cd community
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt     # macOS/Linux: .venv/bin/...
cp .env.example .env
# In .env set: SECRET_KEY and ROUTES_SSO_SECRET (each: python -c "import secrets; print(secrets.token_hex(32))"),
# PUBLIC_BASE_URL=http://localhost:3000

# Web app
cd accessforge/apps/web
npm install
cp .env.example .env

# Routes API (needs PostgreSQL + PostGIS; uv: pip install uv)
cd accessforge/services/api
python -m uv sync --extra dev
cp .env.example .env    # set DATABASE_URL and the same ROUTES_SSO_SECRET
python -m uv run alembic upgrade head
```

Optional, in `community/.env`:
- `TELEGRAM_BOT_TOKEN`: get one from @BotFather.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: the redirect URI is `http://localhost:3000/auth/google/callback`.
- Twilio, for SMS and WhatsApp.
- `ANTHROPIC_API_KEY`, or a local Ollama with `qwen2.5:3b`, for the AI that reads news and WhatsApp.

## Run it

Use three terminals and open http://localhost:3000.

```sh
cd community && .venv/Scripts/python app.py                          # :5000
cd accessforge/services/api && python -m uv run uvicorn accessforge_api.main:create_app --factory --port 8000
cd accessforge/apps/web && npm run dev                                # :3000
```

Without PostgreSQL the Routes pages show a polite "service could not complete" message. Everything
else still works.

### Windows gotchas
- If Python says *"An Application Control policy has blocked this file"* (Smart App Control and
  SQLAlchemy), reinstall SQLAlchemy without compiled parts and run with the runtime flag:
  `DISABLE_SQLALCHEMY_CEXT=1 .venv/Scripts/python -m pip install --force-reinstall --no-deps --no-binary sqlalchemy sqlalchemy==<same version>`,
  then start the service with `DISABLE_SQLALCHEMY_CEXT_RUNTIME=1`.
- If a page shows old behaviour, check that nothing else is listening on port 5000 or 3000.
  Stopping `npm run dev` can leave `next` running; `taskkill /PID <pid> /F /T` stops it.
- Prettier warnings that only concern CRLF line endings come from git checkout. Use
  `npx prettier --check --end-of-line auto <files>` to see real formatting problems.

## Test before every commit

Run the checks for each part you touched. All must pass.

```sh
# Web (accessforge/apps/web)
npx tsc --noEmit
npx eslint src next.config.ts
npx prettier --check --end-of-line auto <changed files>
npx vitest run --no-file-parallelism        # parallel runs can time out on slow machines

# Community service (community/)
.venv/Scripts/python -m pytest tests -q

# Routes API (accessforge/services/api)
python -m uv run ruff check accessforge_api tests migrations
python -m uv run ruff format --check accessforge_api tests
python -m uv run mypy accessforge_api
python -m uv run pytest -q    # DB tests skip without TEST_DATABASE_URL (a disposable *_test PostGIS DB)
```

Known existing problem: `tests/test_api.py::test_startup_requires_database_configuration` fails on
Windows. It also failed before the recent changes, so don't chase it unless asked.

Then look at what you changed in the browser at http://localhost:3000. Check the page, the console
for errors, and the keyboard.

## Rules the code follows

### Design (the AccessForge look; keep it)
Use the existing pieces and don't invent new styles:
- Tokens and utilities are in `src/app/globals.css`: `af-panel`, `af-h2`, `af-eyebrow`, `af-display`,
  `af-button-primary`, `af-button-secondary`, `af-link`, `af-select`.
- Components are in `src/components/ui`:
  - `PageHeader` starts every page and gives it its single h1.
  - `Badge` is a typeset label, not a pill.
  - `Notice` and `Card` cover notes and panels.
- The input class is `INPUT_CLASS` in `src/components/report/ReportField.tsx`.
- Fonts are Fraunces (headings) and Atkinson Hyperlegible (body).

### Accessibility (non-negotiable)
- Every page has exactly one h1, from `PageHeader`.
- Every map or chart has a list or table with the same information.
- Text contrast is at least 4.5:1, and controls are at least 44px tall (`min-h-11`).
- Colour never carries meaning on its own; every status also has a word.
- Everything works with a keyboard and with reduced motion.
- New components get a Vitest test that includes `expect(await axeViolations(container)).toEqual([])`.

### Writing and privacy
- Use plain, honest wording. Say what data is and isn't ("unverified", "modeled estimate",
  "not an official inspection").
- Community pages carry Community notes; Routes pages carry Routes notes. See `src/lib/disclaimers.ts`.
- Public endpoints return counts, never names, emails or phone numbers.
- Pilot feedback is anonymous by design.

### Code
- **Community service:**
  - New JSON endpoints go in `community/app.py` next to the other `/api/...` routes, after `json_write` is defined.
  - Writes require `@json_write`.
  - Member-only routes use `@api_member`, and admin-only routes use `@api_admin`.
  - Database columns added to existing tables also go into `ensure_schema()`.
- **Routes API:**
  - Schema changes need an Alembic migration in `migrations/versions/`, numbered after the last one.
  - Admin routes use the `Admin` dependency, and reviewer routes use `Reviewer`.
- **Web:**
  - Talk to the Community service with `communityRequest` (`src/lib/community-api.ts`).
  - Talk to the Routes API with the helpers in `src/lib/*-api.ts`.
  - Add new pages to `NAV_ITEMS` in `src/lib/navigation.ts`, and give them an icon in `NAV_ICONS` in `Navigation.tsx`.
- **Writing Python with `\n` escapes:** use your file-editing tool, not shell heredocs. Shell quoting
  turns `\n` into real newlines inside strings.

## Saving and pushing work

The main branch is `main` on `https://github.com/Sarthak-bit-coder/CommunityForge`, and changes reach
it through pull requests.

1. **Start from the latest code:**
   ```sh
   git fetch origin
   git status                      # don't build on top of someone else's uncommitted edits
   git checkout -b <short-topic-name> origin/main      # or continue an existing feature branch
   ```
2. **Make small, focused commits** after the tests above pass. Stage only the files you changed:
   ```sh
   git add <the files you changed>     # avoid `git add -A`, or check `git status` first
   git commit -m "feat(web): <what changed and why, in plain words>"
   ```
   Commit prefixes used here: `feat`, `fix`, `style`, `chore`, `docs`, with scopes `(web)`, `(community)` or `(api)`.
3. **Push and open a pull request:**
   ```sh
   git push -u origin <branch>
   gh pr create --base main --fill      # or use the link git prints
   ```
   In the PR description say what changed, how you tested it, and anything a person must set up
   (a new `.env` setting, for example).
4. **Never:**
   - commit `.env`, `*.db`, `instance/`, uploads or `node_modules`
   - force-push `main`
   - rewrite pushed history
   - skip hooks or tests to get a push through

   If a test fails, fix the cause or say so in the PR.

## Where things were left (handover, 2026-11-28)

Branch `fix/community-shell-notes` (pushed; not merged yet) added:
- the combined home page
- one account for both apps
- the `/admin` area with Community and Routes tabs
- the Community pilot dashboard
- forgot/reset password and Google sign-in
- news that covers Fremont ZIP codes by default, plus GDELT as a news source

Open items:
- Merge `fix/community-shell-notes` into `main` through a pull request.
- Not yet tested against a live PostgreSQL: the Routes API pieces (admin moderation, the 0008 migration, single sign-in on Routes).
- GDELT answered 429 (rate-limited) from the original developer's network. Check that it returns articles from yours.
- Someone was changing the site's teal accent to blue (`globals.css`, `community/static/style.css` and a few
  map files), but that work was never committed. If you want that colour change, make it on purpose in
  `globals.css` tokens. Every text colour must still meet 4.5:1 contrast.
- Phone-width layout of the new pages hasn't been checked in a real browser yet.
