# Taskboard

> Feel free to change this project however you like. The current visual identity (name, colors, palettes and layout) is only a starting point, so you don't need to keep it.

Taskboard is a project tracker for software teams. A project has a Kanban or Scrum board, a backlog, sprints, epics and releases. People work together on items through comments, images and attachments, @mentions and real-time notifications. A project can be linked to GitHub, GitLab or Bitbucket so that branches, commits and pull requests show up on the items they mention.

## Features

- **Projects**: Kanban or Scrum template, a key used for item keys (`MH-123`), starred and recent projects in the sidebar.
- **Board**: configurable columns grouped into To Do, In Progress and Done. Items move by drag and drop. Swimlanes and filters by person, type, priority and epic.
- **Backlog and sprints**: plan, start and complete sprints. Bulk-move items between the backlog and sprints.
- **Items**: stories, tasks and bugs with priority, assignee, labels, subtasks, epic, fix versions and a change history.
- **Comments**: @mentions, inline images, and images in the description by paste, drop or upload.
- **Epics**: colored epics with progress, in a side panel next to the backlog.
- **Releases**: each release has its own page. Items are added with a search dialog, and releasing asks for confirmation.
- **Reports**: sprint burndown, cumulative flow and workload per person.
- **Notifications**: in-app and real-time, through Laravel Reverb.
- **Access**: each project is open, limited or private. Members are viewers, members or admins of the project. People with the app-wide admin role manage users.
- **Accounts**: email verification, two-factor authentication, passkeys and profile photos.
- **Appearance**: light and dark themes, color palettes, and an optional animated background.
- **Languages**: English, Brazilian Portuguese and Spanish.

## Tech stack

| Layer                  | Technology                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Backend                | PHP 8.5, Laravel 13, Laravel Fortify (authentication), Laravel Reverb (WebSockets), Laravel Wayfinder (typed routes) |
| Frontend               | Inertia.js v3, React 19, TypeScript, Tailwind CSS 4, Radix UI, lucide-react, sonner                                  |
| Build                  | Vite+ (`vp`): Vite build, oxfmt formatter, oxlint linter                                                             |
| Database               | MySQL 8.4 (Sail). SQLite works for a quick local run                                                                 |
| Queue, cache, sessions | Database drivers                                                                                                     |
| File storage           | S3-compatible object storage: RustFS locally, Amazon S3 or any S3-compatible service in production                   |
| Mail                   | Mailpit locally, any Laravel mail driver in production                                                               |
| Local environment      | Laravel Sail (Docker Compose)                                                                                        |
| Quality                | Pest 5 (feature, unit, architecture and browser tests with Playwright), Larastan, Rector, Pint                       |
| Package managers       | Composer and pnpm                                                                                                    |

## Requirements

- Docker Desktop, or another Docker engine with Compose
- Git

PHP, Composer, Node and pnpm all run inside the Sail container, so you don't need them on your machine. The only exception is the first `composer install` below, which runs in a throwaway container.

## Installation

1. **Clone the repository.**

    ```bash
    git clone <repository-url> taskboard
    ```

    ```bash
    cd taskboard
    ```

2. **Install the PHP dependencies.** This makes `vendor/bin/sail` available.

    ```bash
    docker run --rm -u "$(id -u):$(id -g)" -v "$(pwd):/var/www/html" -w /var/www/html laravelsail/php84-composer:latest composer install --ignore-platform-reqs
    ```

    This throwaway container uses PHP 8.4 because Sail publishes no Composer image for a newer PHP. `--ignore-platform-reqs` lets it install the locked versions anyway. The app itself runs on PHP 8.6: Sail builds that image from `vendor/laravel/sail/runtimes/8.6`, which this step downloads.

3. **Create the environment file.**

    ```bash
    cp .env.example .env
    ```

    Then set these values in `.env` so the app talks to the Sail services:

    ```dotenv
    APP_URL=http://localhost

    DB_CONNECTION=mysql
    DB_HOST=mysql
    DB_PORT=3306
    DB_DATABASE=laravel
    DB_USERNAME=sail
    DB_PASSWORD=password

    MAIL_MAILER=smtp
    MAIL_HOST=mailpit
    MAIL_PORT=1025

    ATTACHMENTS_DISK=s3
    AWS_ACCESS_KEY_ID=sail
    AWS_SECRET_ACCESS_KEY=password
    AWS_DEFAULT_REGION=us-east-1
    AWS_BUCKET=local
    AWS_ENDPOINT=http://rustfs:9000
    AWS_USE_PATH_STYLE_ENDPOINT=true
    ```

4. **Start the containers.** This starts the app, MySQL, Mailpit and RustFS.

    ```bash
    vendor/bin/sail up -d
    ```

5. **Generate the app key and set the Reverb credentials.**

    ```bash
    vendor/bin/sail artisan key:generate
    ```

    Then set `REVERB_APP_ID`, `REVERB_APP_KEY` and `REVERB_APP_SECRET` in `.env` to any values of your own, for example random strings. Locally they only have to match between the Reverb server and the browser, and both read them from `.env`.

6. **Create the storage bucket.** Open the RustFS console at http://localhost:9001, sign in with `sail` / `password` and create a bucket named `local`. It must match `AWS_BUCKET`.

7. **Run the migrations and seed demo data.**

    ```bash
    vendor/bin/sail artisan migrate --seed
    ```

8. **Install the frontend dependencies and build the assets.**

    ```bash
    vendor/bin/sail pnpm install
    ```

    ```bash
    vendor/bin/sail pnpm run build
    ```

9. **Start the background processes.** Each one runs in its own terminal and stays running.

    ```bash
    vendor/bin/sail artisan queue:listen --tries=1 --timeout=0
    ```

    ```bash
    vendor/bin/sail artisan reverb:start
    ```

    For hot reloading while you work on the frontend:

    ```bash
    vendor/bin/sail pnpm run dev
    ```

10. **Open the app** at http://localhost and sign in with the seeded admin account: `test@example.com` / `password`.

### Local services

| Service                     | URL                   |
| --------------------------- | --------------------- |
| App                         | http://localhost      |
| Vite dev server             | http://localhost:5173 |
| Reverb (WebSockets)         | ws://localhost:8080   |
| Mailpit (caught emails)     | http://localhost:8025 |
| RustFS console (S3 storage) | http://localhost:9001 |
| MySQL                       | `localhost:3306`      |

Every port can be changed in `.env` through `APP_PORT`, `VITE_PORT`, `REVERB_PORT`, `FORWARD_DB_PORT`, `FORWARD_MAILPIT_DASHBOARD_PORT` and `FORWARD_RUSTFS_CONSOLE_PORT`.

## Integrations

### GitHub, GitLab and Bitbucket

A project admin connects one code host on the project's **Integrations** tab and then links repositories. Linking a repository creates a webhook on it. After that, the app records:

- branches and their commits
- pull requests, their reviews and their checks

Each of these is attached to the items whose key appears in the branch name, a commit message or the pull request title, for example `MH-123`.

A code host shows up as an option only when both its client ID and secret are set. Create an OAuth app on each host you want to offer, with this callback URL:

```
{APP_URL}/code-hosts/{github|gitlab|bitbucket}/callback
```

| Host      | Where to create the OAuth app              | Permissions                                                                                   | Environment variables                                                              |
| --------- | ------------------------------------------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| GitHub    | Settings → Developer settings → OAuth Apps | `repo`, `admin:repo_hook` (requested by the app)                                              | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_URL` (for GitHub Enterprise)   |
| GitLab    | User or group settings → Applications      | `api`                                                                                         | `GITLAB_CLIENT_ID`, `GITLAB_CLIENT_SECRET`, `GITLAB_URL` (for self-managed GitLab) |
| Bitbucket | Workspace settings → OAuth consumers       | Set on the consumer: Repositories read and admin, Pull requests read, Webhooks read and write | `BITBUCKET_CLIENT_ID`, `BITBUCKET_CLIENT_SECRET`                                   |

Webhooks are delivered to `{APP_URL}/repositories/{repository}/events`, and each one is verified with a secret created for its repository. The code host has to be able to reach this URL. For local development, expose the app through a tunnel such as ngrok or Expose, and set `APP_URL` to the tunnel's URL.

### File storage (S3)

Attachments, images in comments and descriptions, and profile photos are stored on the disk named by `ATTACHMENTS_DISK`, which is `s3` by default. Files are never public. The app serves them only to people who can see the item, or, for profile photos, to signed-in people.

In production, point the `AWS_*` variables at an Amazon S3 bucket or any S3-compatible service. Leave `AWS_ENDPOINT` empty for Amazon S3. Set `AWS_USE_PATH_STYLE_ENDPOINT=true` for services that need path-style URLs, such as RustFS or MinIO.

### Real-time updates (Laravel Reverb)

Board changes and notifications are broadcast over Laravel Reverb, so other people see moves and new activity without reloading the page. `reverb:start` must be running, and the `VITE_REVERB_*` values must reach the browser, so rebuild the assets after changing them.

### Mail

Locally, every email is caught by Mailpit. In production, set `MAIL_MAILER` and its settings for your provider. Postmark, Resend and Amazon SES keys are already wired in `config/services.php`.

### Queue

Notifications and other background work run on the `database` queue. Keep a worker running in every environment:

```bash
vendor/bin/sail artisan queue:work
```

## Development

### Common commands

| Task                              | Command                                          |
| --------------------------------- | ------------------------------------------------ |
| Start or stop the containers      | `vendor/bin/sail up -d` / `vendor/bin/sail stop` |
| Frontend dev server               | `vendor/bin/sail pnpm run dev`                   |
| Production build                  | `vendor/bin/sail pnpm run build`                 |
| Reset the database with demo data | `vendor/bin/sail artisan migrate:fresh --seed`   |
| Tail the logs                     | `vendor/bin/sail artisan pail`                   |

### Code quality

| Check                          | Command                                                 |
| ------------------------------ | ------------------------------------------------------- |
| PHP formatting (Pint)          | `vendor/bin/sail bin pint`                              |
| PHP static analysis (Larastan) | `vendor/bin/sail bin phpstan analyse --memory-limit=1G` |
| PHP refactoring rules (Rector) | `vendor/bin/sail bin rector --dry-run`                  |
| TS formatting (oxfmt)          | `vendor/bin/sail pnpm run format`                       |
| TS linting (oxlint)            | `vendor/bin/sail pnpm run lint`                         |
| TS types                       | `vendor/bin/sail pnpm run types:check`                  |

Husky runs these checks as Git hooks:

- **pre-commit:** formats and lints the staged files.
- **pre-push:** runs every check and the test suite.

### Tests

The tests use the `testing` database configured in `.env.testing`. Create that file before running any test.

```bash
vendor/bin/sail artisan test --compact --parallel --exclude-testsuite=Browser
```

The browser tests drive Chromium through Playwright. They run against built assets, so build first and make sure the Vite dev server isn't running: `public/hot` must not exist.

```bash
vendor/bin/sail pnpm run build
```

```bash
vendor/bin/sail artisan test --compact tests/Browser
```

### Project conventions

This codebase follows these conventions:

- REST resource routes, with single-action controllers where they fit
- Actions with a single `handle()` method
- small Form Requests
- feature tests that mirror the `app/` structure
- the automated quality gates

The following folders are generated, so don't edit them by hand:

- `resources/js/actions`, `resources/js/routes` and `resources/js/wayfinder`: created by Wayfinder during the Vite build.
- `resources/js/components/ui`: comes from the starter kit.

New translation keys go at the end of `lang/pt_BR.json` and `lang/es.json`.
