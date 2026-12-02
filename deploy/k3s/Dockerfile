# Canvas image for the shared k3s dev instance.
# Build context is the repo root:
#   docker build -f deploy/k3s/Dockerfile -t canvas-k3s .
# Based on Dockerfile.production, but RAILS_ENV=development and dev assets,
# so the shared instance runs the same code paths as a local dev setup.
ARG RUBY=3.4

FROM instructure/ruby-passenger:$RUBY-jammy
ARG RUBY
ARG POSTGRES_CLIENT=14
ENV APP_HOME /usr/src/app/
ENV RAILS_ENV development
ENV NGINX_MAX_UPLOAD_SIZE 10g
ENV LANG en_US.UTF-8
ENV LANGUAGE en_US.UTF-8
ENV LC_CTYPE en_US.UTF-8
ENV LC_ALL en_US.UTF-8
ARG CANVAS_RAILS=8.0
ENV CANVAS_RAILS=${CANVAS_RAILS}
ENV NODE_MAJOR 20
ENV GEM_HOME /home/docker/.gem/$RUBY
ENV PATH ${APP_HOME}bin:$GEM_HOME/bin:$PATH
ENV BUNDLE_APP_CONFIG /home/docker/.bundle

WORKDIR $APP_HOME
USER root

RUN mkdir -p /etc/apt/keyrings \
  && curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg \
  && echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" | tee /etc/apt/sources.list.d/nodesource.list \
  && printf 'path-exclude /usr/share/doc/*\npath-exclude /usr/share/man/*' > /etc/dpkg/dpkg.cfg.d/01_nodoc \
  && echo "deb http://apt.postgresql.org/pub/repos/apt/ $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list \
  && curl -sS https://www.postgresql.org/media/keys/ACCC4CF8.asc | apt-key add - \
  && add-apt-repository ppa:git-core/ppa -ny \
  && apt-get update -qq \
  && apt-get install -qqy --no-install-recommends \
       nodejs libxmlsec1-dev python3-lxml python-is-python3 libicu-dev \
       libidn11-dev parallel postgresql-client-$POSTGRES_CLIENT tzdata unzip \
       pbzip2 git build-essential \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /home/docker/.gem/ruby/$RUBY_MAJOR.0

RUN gem install bundler --no-document -v 2.5.10 \
  && find $GEM_HOME ! -user docker | xargs chown docker:docker
RUN npm install -g npm@9.8.1 && npm cache clean --force
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare yarn@1.19.1 --activate

USER docker

COPY --chown=docker:docker . /usr/src/app
# Config for the k3s deployment (service names come from the manifests).
COPY --chown=docker:docker docker-compose/config/cache_store.yml \
     docker-compose/config/database.yml \
     docker-compose/config/delayed_jobs.yml \
     docker-compose/config/dynamic_settings.yml \
     docker-compose/config/outgoing_mail.yml \
     docker-compose/config/redis.yml \
     docker-compose/config/security.yml \
     deploy/k3s/config/domain.yml \
     config/
RUN mkdir -p tmp/files log

ENV COMPILE_ASSETS_BRAND_CONFIGS=0
ENV COMPILE_ASSETS_NPM_INSTALL=0
RUN unset RUBY && bundle config --global build.nokogiri --use-system-libraries && \
    bundle config --global build.ffi --enable-system-libffi && \
    bundle install --jobs 8
# database.yml / security.yml read these at boot, even for the asset compile.
ENV POSTGRES_PASSWORD=sekret
ENV ENCRYPTION_KEY=facdd3a131ddd8988b14f6e4e01039c93cfa0160
RUN (yarn install --frozen-lockfile || yarn install --frozen-lockfile --network-concurrency 1) && \
    bin/rails canvas:compile_assets_dev --trace
