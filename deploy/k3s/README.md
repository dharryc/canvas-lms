# Canvas dark mode: getting started

We're adding a dark mode to Canvas. This is mostly frontend work: React in `ui/` and
brandable CSS in `app/stylesheets/`.

## Shared demo instance

A shared copy of Canvas with demo data is running at
https://canvas.velociraptor-arcturus.ts.net (no VPN needed). Use it to see what
the fork currently looks like in each role. It's for looking, not for developing: you
run your own copy locally (below).

Everything uses the password `darkmode123`, except the admin.

| Role | Login |
|---|---|
| Admin | `admin@example.com` / `darkmode-admin` |
| Teacher | `teacher@example.com` |
| TA | `ta@example.com` |
| Designer | `designer@example.com` |
| Observer (watches Sam) | `observer@example.com` |
| Student | `student@example.com` (Sam), also `alex@`, `jordan@`, `riley@`, `casey@example.com` |

Courses: **Intro to Dark Mode 101** (the main one: assignments, quiz, rubric,
discussions, modules, pages, calendar events), **Design Studio 200**, and an
unpublished **Draft Course**. Don't put real data in any of it.

## Run Canvas locally

You need Docker with the compose plugin, about 8 GB of free RAM and 20 GB of disk.
The first build takes a while (images, gems, yarn, asset compile). From the repo root:

```bash
cp docker-compose/config/*.yml config/                                      # only the .yml files
cp config/docker-compose.override.yml.example docker-compose.override.yml   # mounts your source, adds the webpack watcher
docker compose build --pull
docker compose up --no-start web
docker compose run --rm web ./script/install_assets.sh
docker compose run --rm web bundle exec rake db:create db:initial_setup
docker compose up -d                                                        # web, jobs, webpack (watcher), postgres, redis
```

Open http://canvas.docker/ (add `127.0.0.1 canvas.docker` to `/etc/hosts` if it doesn't
resolve). The `webpack` service rebuilds the frontend when you edit files. After pulling
new code, run `./script/docker_dev_update.sh`.

More detail: `doc/docker/developing_with_docker.md`.

## Demo data in your local copy

Your local database starts empty. To get the same users and courses as the shared
instance, run the seed script inside your web container:

```bash
docker compose run --rm -T web bundle exec rails runner - < deploy/k3s/seed.rb
```

It's safe to run more than once. Every user it creates has the password `darkmode123`.
