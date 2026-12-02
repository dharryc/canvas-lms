#!/usr/bin/env bash
# Load demo users/courses/assignments into the shared instance (idempotent).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
kubectl --context "${KUBE_CONTEXT:-snow}" -n canvas exec -i deploy/canvas -c web -- \
  bundle exec rails runner - < "$HERE/seed.rb"
