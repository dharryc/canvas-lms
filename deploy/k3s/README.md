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

You need Docker with the compose plugin (Linux, macOS, or Windows via WSL2), about 8 GB
of free RAM and 20 GB of disk. The first build takes a while (images, gems, yarn,
asset compile), so expect 20+ minutes.

Every command below is its own block. Run them one at a time, in order, from the repo
root, and wait for each to finish before starting the next. If one fails, stop and fix
it (see Troubleshooting) instead of continuing. They work in bash, zsh and fish.

### 1. Get the code

```bash
git clone https://github.com/dharryc/canvas-lms.git
```

```bash
cd canvas-lms
```

```bash
git checkout dark
```

### 2. Configuration

Copy the default config files:

```bash
cp docker-compose/config/*.yml config/
```

Copy the compose override (mounts your source into the containers and adds the webpack watcher):

```bash
cp config/docker-compose.override.yml.example docker-compose.override.yml
```

Make Canvas use `localhost:3000` as its address:

```bash
printf 'development:\n  domain: "localhost:3000"\nproduction:\n  domain: "localhost:3000"\ntest:\n  domain: localhost\n' > config/domain.yml
```

Publish the web container on port 3000:

```bash
printf 'services:\n  web:\n    ports:\n      - "3000:80"\n' > docker-compose.local.ports.yml
```

Tell compose which files to use (this also creates the `.env` file the override requires):

```bash
echo 'COMPOSE_FILE=docker-compose.yml:docker-compose.override.yml:docker-compose.local.ports.yml' > .env
```

### 3. Build the images

`USER_ID` makes the container's user match yours so it can write to your checkout
(without it, `bundle install` fails writing `Gemfile.lock`). This is the slow step.

```bash
docker compose build --pull --build-arg USER_ID=$(id -u)
```

### 4. Install dependencies and set up the database

Create the containers:

```bash
docker compose up --no-start web
```

Install gems and node modules and compile the assets (slow):

```bash
docker compose run --rm web ./script/install_assets.sh
```

Create the database and the admin login shown above (the `-e` variables skip the
interactive prompts):

```bash
docker compose run --rm -e CANVAS_LMS_ADMIN_EMAIL=admin@example.com -e CANVAS_LMS_ADMIN_PASSWORD=darkmode-admin -e "CANVAS_LMS_ACCOUNT_NAME=Dark Mode Class" -e CANVAS_LMS_STATS_COLLECTION=opt_out web bundle exec rake db:create db:initial_setup
```

### 5. Start Canvas and load the demo data

Start everything (web, jobs, webpack watcher, postgres, redis):

```bash
docker compose up -d
```

Load the demo users and courses (safe to run again):

```bash
docker compose run --rm -T web bundle exec rails runner - < deploy/k3s/seed.rb
```

Open **http://localhost:3000/**. The first page load is slow while Rails warms up.
Log in as `admin@example.com` / `darkmode-admin`, or as any demo user above
(password `darkmode123`).

The `docker compose` warning "the attribute `version` is obsolete" is harmless.

### Day to day

Start Canvas:

```bash
docker compose up -d
```

Stop it (keeps your database):

```bash
docker compose down
```

Watch the frontend rebuild after you edit `ui/` or `app/stylesheets/`:

```bash
docker compose logs -f webpack
```

Watch the Rails log:

```bash
docker compose logs -f web
```

Edit files normally on your machine: the source is mounted into the containers and the
`webpack` service rebuilds on save, then refresh the page. After pulling new code, run
`./script/docker_dev_update.sh`. More detail: `doc/docker/developing_with_docker.md`.

### Start over from scratch

Delete the containers, the database, and the built images:

```bash
docker compose down -v --rmi local --remove-orphans
```

Delete the generated config files:

```bash
rm .env docker-compose.override.yml docker-compose.local.ports.yml
```

Then redo step 2 onwards. (The `config/*.yml` copies are untracked and step 2 overwrites
them, so you can leave them in place.)

### Troubleshooting

- **`Could not resolve host` while building or installing:** Docker's containers can't use
  your DNS. This happens when your machine resolves only through a VPN or Tailscale
  (`cat /etc/resolv.conf` shows `100.100.100.100`). Turn the VPN off while you build, or
  set a DNS server for Docker (`{"dns": ["1.1.1.1", "8.8.8.8"]}` in
  `/etc/docker/daemon.json`, then restart Docker).
- **`error while trying to write to /usr/src/app/Gemfile.lock`:** you built without
  `--build-arg USER_ID=$(id -u)`. Run the "start over" commands, then redo from step 2.
- **`env file ... .env not found`:** create it (`touch .env`), or redo step 2.
- **Port 3000 already in use:** change `3000:80` in `docker-compose.local.ports.yml`
  and the domain in `config/domain.yml` to the same new port.
- **Page loads but looks unstyled / old:** check `docker compose logs webpack` for build errors.
