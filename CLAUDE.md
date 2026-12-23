# CLAUDE.md

This file is the source of truth for all work in this repository. The rules below are mandatory.

## 1. Language and code style

- Write all code, class/method/variable names, API messages, `README.md` and commit messages in English.
- **No unnecessary code comments.** Do not add comments that explain obvious code: no step-by-step `// ...` notes and no generated Javadoc boilerplate. Leave any existing comments written by the user unchanged. Code must be self-documenting through clear naming.
- **Backend:** Java 25 (Virtual Threads), Spring Boot 4.x, Gradle, PostgreSQL, Flyway, OpenAPI/Swagger. Handle errors with `@RestControllerAdvice` and problem details (RFC 7807).
- **Frontend:** React + TypeScript + Vite, clearly split into `components/`, `hooks/`, `api/` and `types/`. Build charts with Recharts.
- **Quality:**
  - No `TODO`s or mocks in production code.
  - Validate input data with `jakarta.validation`.
  - Never commit secrets. Use environment variables and `.env.example`.

## 2. Architecture and testing

- Keep a clean separation of layers: `controller`, `service`, `repository`, `domain`/`dto`, `engine`/`config`.
- Every key backend module must have:
  - unit tests (JUnit 5 + Mockito),
  - integration tests (Spring Boot Test, with Testcontainers for PostgreSQL wherever the database is involved).
- Before every commit, run the build and tests (e.g. `./gradlew build` / `npm run build`) and fix any errors.

## 3. Git and commit rules

- Work in small, logical, atomic steps: **one completed element = one commit**. Never commit the whole project as a single large commit.
- Use **Conventional Commits**: `feat:`, `fix:`, `test:`, `refactor:`, `chore:`, `docs:`, `ci:`.
  - Example: `feat(backend): add load test execution engine with virtual threads`
- Write a short, specific title in the imperative mood, up to 72 characters, with no trailing period.
- For non-trivial changes, add a commit body with 2–4 bullet lines explaining **what** changed and **why**.
- **Do not add** `Co-Authored-By: Claude` trailers or any other AI signatures to commits.
- Before every commit, check `git status` and `git diff --staged` to keep out junk files (`build/`, `.gradle/`, `node_modules/`, `.env`, IDE files).
- Keep `.gitignore` covering Java/Gradle, Node/Vite, Docker, IDE and OS files. It is part of the first commit: `chore: initialize repository with gitignore and CLAUDE.md`.
